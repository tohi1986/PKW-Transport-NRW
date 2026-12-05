package de.pkwtransportnrw.tracker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

public final class TrackingService extends Service implements LocationListener {
    static final String ACTION_START = "de.pkwtransportnrw.tracker.START";
    static final String ACTION_STOP = "de.pkwtransportnrw.tracker.STOP";
    static final String EXTRA_TOKEN = "private_token";

    static final String CHANNEL = "vehicle_tracking";
    private static final int NOTIFICATION_ID = 101;
    private static final long UPDATE_SECONDS = 15;
    private static final long MAX_FIX_AGE_NS = TimeUnit.SECONDS.toNanos(30);
    private static final long MIN_GPS_INTERVAL_MS = 5_000;

    static final class State {
        final boolean active;
        final boolean stopping;
        final int message;
        final long lastSentAt;

        State(boolean active, boolean stopping, int message, long lastSentAt) {
            this.active = active;
            this.stopping = stopping;
            this.message = message;
            this.lastSentAt = lastSentAt;
        }
    }

    private static volatile State state = new State(false, false, R.string.idle, 0);
    static State state() { return state; }

    private final Handler main = new Handler(Looper.getMainLooper());
    private LocationManager locationManager;
    private ScheduledExecutorService executor;
    private ScheduledFuture<?> schedule;
    private volatile Location latestFix;
    private volatile boolean stopping;
    private volatile boolean running;
    private volatile String sessionId;
    private long lastRecordedAt;
    private volatile long lastSentAt;
    private TrackerApi api;

    @Override public IBinder onBind(Intent intent) { return null; }

    @SuppressLint("MissingPermission")
    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_STOP.equals(intent.getAction())) {
            requestStop(R.string.stopped, true);
            return START_NOT_STICKY;
        }
        if (!ACTION_START.equals(intent.getAction()) || running || stopping) return START_NOT_STICKY;

        String token = intent.getStringExtra(EXTRA_TOKEN);
        if (token == null || !token.matches("[0-9a-fA-F]{64}") ||
                checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED ||
                (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)) {
            state = new State(false, false, R.string.permission_required, 0);
            stopSelf();
            return START_NOT_STICKY;
        }

        locationManager = getSystemService(LocationManager.class);
        if (locationManager == null || !locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            state = new State(false, false, R.string.gps_disabled, 0);
            stopSelf();
            return START_NOT_STICKY;
        }

        try {
            createChannel();
            if (!notificationsAllowed()) {
                state = new State(false, false, R.string.permission_required, 0);
                stopSelf();
                return START_NOT_STICKY;
            }
            lastRecordedAt = 0;
            lastSentAt = 0;
            sessionId = null;
            latestFix = null;
            running = true;
            state = new State(true, false, R.string.starting, 0);
            Notification notification = notification(R.string.starting);
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            api = new TrackerApi(token);
            locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, MIN_GPS_INTERVAL_MS,
                    0f, this, Looper.getMainLooper());
            executor = Executors.newSingleThreadScheduledExecutor();
            schedule = executor.scheduleWithFixedDelay(this::sendTick, 0, UPDATE_SECONDS, TimeUnit.SECONDS);
        } catch (RuntimeException ignored) {
            finishOnMain(R.string.service_error);
        }
        return START_NOT_STICKY;
    }

    @Override public void onLocationChanged(Location location) {
        if (running && !stopping) latestFix = new Location(location);
    }

    @Override public void onProviderDisabled(String provider) {
        latestFix = null;
        if (running && !stopping) publish(R.string.gps_disabled);
    }

    @Override public void onProviderEnabled(String provider) {
        if (running && !stopping) publish(R.string.waiting_gps);
    }

    @SuppressWarnings("deprecation")
    @Override public void onStatusChanged(String provider, int status, Bundle extras) { }

    boolean isFresh(Location fix) {
        if (fix == null || !fix.hasAccuracy() || !Float.isFinite(fix.getAccuracy()) ||
                fix.getAccuracy() < 0 || !Double.isFinite(fix.getLatitude()) ||
                !Double.isFinite(fix.getLongitude())) return false;
        long age = SystemClock.elapsedRealtimeNanos() - fix.getElapsedRealtimeNanos();
        return age >= 0 && age <= MAX_FIX_AGE_NS && fix.getTime() > lastRecordedAt;
    }

    private void sendTick() {
        if (!running || stopping) return;
        try {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED ||
                    (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) ||
                    !notificationsAllowed()) {
                main.post(() -> requestStop(R.string.permission_required, true));
                return;
            }

            // Start the backend session once, then use its ID for every update.
            if (sessionId == null) sessionId = api.start();
            if (stopping) return;

            Location fix = latestFix;
            if (!isFresh(fix)) {
                publish(locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
                        ? R.string.waiting_gps : R.string.gps_disabled);
                return;
            }

            // Do not resend a duplicate fix if an earlier HTTP response was lost.
            lastRecordedAt = fix.getTime();
            api.update(sessionId, fix.getLatitude(), fix.getLongitude(), fix.getAccuracy(), fix.getTime());
            lastSentAt = System.currentTimeMillis();
            publish(R.string.live);
        } catch (TrackerApi.ApiException error) {
            if (stopping) return;
            if (error.status == 401) {
                main.post(() -> requestStop(R.string.invalid_token, false));
            } else if (error.status == 409) {
                main.post(() -> requestStop(R.string.session_expired, false));
            } else {
                publish(error.status == 400 ? R.string.reject_fix : R.string.network_error);
            }
        } catch (SecurityException ignored) {
            main.post(() -> requestStop(R.string.permission_required, true));
        } catch (Exception ignored) {
            publish(R.string.network_error);
        }
    }

    private void publish(int message) {
        main.post(() -> {
            if (!running || stopping) return;
            state = new State(true, false, message, lastSentAt);
            try {
                getSystemService(NotificationManager.class).notify(NOTIFICATION_ID, notification(message));
            } catch (SecurityException ignored) {
                requestStop(R.string.permission_required, true);
            }
        });
    }

    private void requestStop(int finalMessage, boolean sendStop) {
        if (!running || stopping) {
            if (!running) stopSelf();
            return;
        }
        stopping = true;
        state = new State(true, true, R.string.stopping, lastSentAt);
        removeLocationUpdates();
        if (schedule != null) schedule.cancel(false);
        try {
            getSystemService(NotificationManager.class).notify(NOTIFICATION_ID, notification(R.string.stopping));
        } catch (SecurityException ignored) { }

        if (executor == null) {
            finishOnMain(finalMessage);
            return;
        }

        // Serialize the stop after any in-flight update so it cannot revive the session.
        executor.execute(() -> {
            int message = finalMessage;
            if (sendStop && sessionId != null) {
                try {
                    api.stop(sessionId);
                } catch (Exception ignored) {
                    message = R.string.stopped_offline;
                }
            }
            int result = message;
            main.post(() -> finishOnMain(result));
        });
    }

    private void removeLocationUpdates() {
        if (locationManager != null) {
            try { locationManager.removeUpdates(this); } catch (RuntimeException ignored) { }
        }
        latestFix = null;
    }

    private void finishOnMain(int message) {
        running = false;
        stopping = false;
        removeLocationUpdates();
        if (schedule != null) schedule.cancel(false);
        if (executor != null) executor.shutdownNow();
        sessionId = null;
        api = null;
        state = new State(false, false, message, lastSentAt);
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override public void onDestroy() {
        removeLocationUpdates();
        if (executor != null) executor.shutdownNow();
        if (running) state = new State(false, false, R.string.stopped_offline, lastSentAt);
        running = false;
        stopping = true;
        super.onDestroy();
    }

    private boolean notificationsAllowed() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        return manager.areNotificationsEnabled() && channel != null &&
                channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private void createChannel() {
        NotificationChannel channel = new NotificationChannel(CHANNEL,
                getString(R.string.notification_channel), NotificationManager.IMPORTANCE_LOW);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    private Notification notification(int message) {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openIntent = PendingIntent.getActivity(this, 1, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent stop = new Intent(this, TrackingService.class).setAction(ACTION_STOP);
        PendingIntent stopIntent = PendingIntent.getService(this, 2, stop,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_location_notification)
                .setContentTitle(getString(R.string.notification_title))
                .setContentText(getString(message))
                .setContentIntent(openIntent)
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setOnlyAlertOnce(true)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(null, getString(R.string.notification_stop), stopIntent).build())
                .build();
    }
}
