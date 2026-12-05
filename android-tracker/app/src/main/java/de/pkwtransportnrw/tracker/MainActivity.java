package de.pkwtransportnrw.tracker;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.text.DateFormat;
import java.util.Date;

public final class MainActivity extends Activity {
    private static final int BACKGROUND = Color.rgb(2, 7, 20);
    private static final int PANEL = Color.rgb(12, 21, 37);
    private static final int AMBER = Color.rgb(251, 191, 36);
    private static final int CYAN = Color.rgb(34, 211, 238);
    private static final int TEXT = Color.rgb(241, 245, 249);
    private static final int MUTED = Color.rgb(148, 163, 184);
    private static final int BORDER = Color.rgb(37, 50, 70);
    private static final int REQUEST_LOCATION = 12;
    private static final int REQUEST_NOTIFICATION = 13;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private SecretStorage storage;
    private TextView statusMessage;
    private TextView lastUpdate;
    private View indicator;
    private Button startButton;
    private Button stopButton;
    private EditText tokenInput;
    private CheckBox rememberToken;
    private boolean permissionFlow;
    private long startPendingUntil;

    private final Runnable refresh = new Runnable() {
        @Override public void run() {
            renderState();
            handler.postDelayed(this, 750);
        }
    };

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        storage = new SecretStorage(this);
        buildUi();
        renderState();
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private GradientDrawable shape(int color, int radius, int stroke) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(dp(radius));
        if (stroke != 0) drawable.setStroke(dp(1), stroke);
        return drawable;
    }

    private TextView text(int resource, int size, int color, boolean bold) {
        TextView view = new TextView(this);
        view.setText(resource);
        view.setTextSize(size);
        view.setTextColor(color);
        if (bold) view.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return view;
    }

    private LinearLayout column() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        return layout;
    }

    private void add(LinearLayout parent, View child, int topMargin) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        params.topMargin = dp(topMargin);
        parent.addView(child, params);
    }

    private Button action(int label, int fill, int foreground, int stroke) {
        Button button = new Button(this);
        button.setText(label);
        button.setAllCaps(false);
        button.setTextSize(15);
        button.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        button.setTextColor(foreground);
        button.setBackground(shape(fill, 14, stroke));
        button.setMinHeight(dp(54));
        button.setPadding(dp(12), dp(12), dp(12), dp(12));
        return button;
    }

    @SuppressWarnings("deprecation")
    private void buildUi() {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(BACKGROUND);
        LinearLayout root = column();
        root.setPadding(dp(22), dp(24), dp(22), dp(26));
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        scroll.addView(root, new ScrollView.LayoutParams(
                ScrollView.LayoutParams.MATCH_PARENT, ScrollView.LayoutParams.WRAP_CONTENT));
        if (Build.VERSION.SDK_INT >= 30) {
            scroll.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                scroll.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        } else {
            scroll.setOnApplyWindowInsetsListener((view, insets) -> {
                scroll.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
                return insets.consumeSystemWindowInsets();
            });
        }
        setContentView(scroll);

        ImageView icon = new ImageView(this);
        icon.setImageResource(R.drawable.ic_tracker);
        icon.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        root.addView(icon, new LinearLayout.LayoutParams(dp(72), dp(72)));

        TextView title = text(R.string.app_name, 25, TEXT, true);
        title.setGravity(Gravity.CENTER);
        add(root, title, 8);
        TextView subtitle = text(R.string.subtitle, 11, AMBER, true);
        subtitle.setGravity(Gravity.CENTER);
        subtitle.setLetterSpacing(0.08f);
        add(root, subtitle, 5);

        LinearLayout statusPanel = column();
        statusPanel.setBackground(shape(PANEL, 18, BORDER));
        statusPanel.setPadding(dp(18), dp(18), dp(18), dp(18));
        add(root, statusPanel, 24);

        TextView statusLabel = text(R.string.status_label, 11, AMBER, true);
        statusLabel.setLetterSpacing(0.08f);
        add(statusPanel, statusLabel, 0);
        LinearLayout statusRow = new LinearLayout(this);
        statusRow.setGravity(Gravity.CENTER_VERTICAL);
        indicator = new View(this);
        indicator.setBackground(shape(MUTED, 10, 0));
        LinearLayout.LayoutParams dotParams = new LinearLayout.LayoutParams(dp(12), dp(12));
        dotParams.setMarginEnd(dp(10));
        statusRow.addView(indicator, dotParams);
        statusMessage = text(R.string.idle, 19, TEXT, true);
        statusMessage.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        statusRow.addView(statusMessage, new LinearLayout.LayoutParams(0,
                LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        add(statusPanel, statusRow, 11);
        lastUpdate = text(R.string.no_update, 13, MUTED, false);
        add(statusPanel, lastUpdate, 12);
        add(statusPanel, text(R.string.interval, 12, CYAN, true), 6);

        LinearLayout tokenPanel = column();
        tokenPanel.setBackground(shape(PANEL, 18, BORDER));
        tokenPanel.setPadding(dp(18), dp(17), dp(18), dp(16));
        add(root, tokenPanel, 16);

        TextView tokenLabel = text(R.string.token_label, 11, AMBER, true);
        tokenLabel.setLetterSpacing(0.075f);
        add(tokenPanel, tokenLabel, 0);
        tokenInput = new EditText(this);
        tokenInput.setId(View.generateViewId());
        tokenInput.setSingleLine(true);
        tokenInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        tokenInput.setTypeface(Typeface.MONOSPACE);
        tokenInput.setTextColor(TEXT);
        tokenInput.setHintTextColor(MUTED);
        tokenInput.setHint(R.string.token_hint);
        tokenInput.setTextSize(14);
        tokenInput.setFilters(new InputFilter[] { new InputFilter.LengthFilter(64) });
        tokenInput.setBackground(shape(BACKGROUND, 10, BORDER));
        tokenInput.setPadding(dp(12), dp(13), dp(12), dp(13));
        tokenInput.setSaveEnabled(false);
        tokenInput.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        tokenLabel.setLabelFor(tokenInput.getId());
        tokenInput.setContentDescription(getString(R.string.token_hint));
        String existing = storage.load();
        tokenInput.setText(existing);
        add(tokenPanel, tokenInput, 11);

        rememberToken = new CheckBox(this);
        rememberToken.setText(R.string.save_token);
        rememberToken.setTextSize(12);
        rememberToken.setTextColor(TEXT);
        rememberToken.setButtonTintList(ColorStateList.valueOf(CYAN));
        rememberToken.setChecked(!existing.isEmpty());
        rememberToken.setOnCheckedChangeListener((button, checked) -> {
            if (!checked) storage.clear();
        });
        add(tokenPanel, rememberToken, 4);

        startButton = action(R.string.start, AMBER, BACKGROUND, 0);
        startButton.setOnClickListener(v -> confirmStart());
        add(root, startButton, 21);

        stopButton = action(R.string.stop, PANEL, CYAN, CYAN);
        stopButton.setOnClickListener(v -> {
            startService(new Intent(this, TrackingService.class).setAction(TrackingService.ACTION_STOP));
            renderState();
        });
        add(root, stopButton, 10);

        TextView privacy = text(R.string.privacy, 13, MUTED, false);
        privacy.setLineSpacing(dp(2), 1.08f);
        add(root, privacy, 17);
    }

    private String enteredToken() {
        return tokenInput.getText().toString().trim();
    }

    private void confirmStart() {
        if (TrackingService.state().active || permissionFlow) return;
        if (!enteredToken().matches("[0-9a-fA-F]{64}")) {
            tokenInput.setError(getString(R.string.token_invalid));
            tokenInput.requestFocus();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle(R.string.confirm_title)
                .setMessage(R.string.privacy)
                .setNegativeButton(R.string.cancel, null)
                .setPositiveButton(R.string.confirm_start, (dialog, which) -> requestPermissionsAndStart())
                .show();
    }

    private void requestPermissionsAndStart() {
        permissionFlow = true;
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION }, REQUEST_LOCATION);
            return;
        }
        requestNotificationAndStart();
    }

    private void requestNotificationAndStart() {
        if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, REQUEST_NOTIFICATION);
            return;
        }
        launchTracking();
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == REQUEST_LOCATION) {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                requestNotificationAndStart();
            } else {
                permissionFlow = false;
                toast(R.string.permission_denied);
            }
        } else if (requestCode == REQUEST_NOTIFICATION) {
            if (Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
                launchTracking();
            } else {
                permissionFlow = false;
                toast(R.string.permission_denied);
            }
        }
        renderState();
    }

    private void launchTracking() {
        permissionFlow = false;
        String token = enteredToken();
        if (!token.matches("[0-9a-fA-F]{64}")) {
            toast(R.string.token_invalid);
            return;
        }
        android.app.NotificationManager notificationManager = getSystemService(android.app.NotificationManager.class);
        if (!notificationManager.areNotificationsEnabled()) {
            toast(R.string.permission_required);
            return;
        }
        LocationManager locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (locationManager == null || !locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            toast(R.string.gps_disabled);
            return;
        }
        if (rememberToken.isChecked()) {
            if (!storage.save(token)) toast(R.string.token_storage_error);
        } else storage.clear();

        try {
            startPendingUntil = SystemClock.elapsedRealtime() + 8_000;
            Intent service = new Intent(this, TrackingService.class)
                    .setAction(TrackingService.ACTION_START)
                    .putExtra(TrackingService.EXTRA_TOKEN, token);
            startForegroundService(service);
            renderState();
        } catch (RuntimeException ignored) {
            startPendingUntil = 0;
            toast(R.string.service_error);
        }
    }

    private void toast(int message) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
    }

    private void renderState() {
        TrackingService.State state = TrackingService.state();
        if (state.active) startPendingUntil = 0;
        boolean pending = !state.active && SystemClock.elapsedRealtime() < startPendingUntil;
        int message = pending ? R.string.starting : state.message;
        String label = getString(message);
        if (!label.contentEquals(statusMessage.getText())) statusMessage.setText(label);
        String timeLabel = state.lastSentAt == 0 ? getString(R.string.no_update) :
                getString(R.string.last_update, DateFormat.getTimeInstance(DateFormat.MEDIUM).format(new Date(state.lastSentAt)));
        if (!timeLabel.contentEquals(lastUpdate.getText())) lastUpdate.setText(timeLabel);

        int dotColor = state.active && state.message == R.string.live ? CYAN :
                state.active || pending ? AMBER : MUTED;
        indicator.setBackground(shape(dotColor, 10, 0));

        startButton.setEnabled(!state.active && !pending && !permissionFlow);
        stopButton.setEnabled(state.active && !state.stopping);
        startButton.setAlpha(startButton.isEnabled() ? 1f : 0.42f);
        stopButton.setAlpha(stopButton.isEnabled() ? 1f : 0.42f);
        tokenInput.setEnabled(!state.active && !pending);
        rememberToken.setEnabled(!state.active && !pending);
    }

    @Override protected void onResume() {
        super.onResume();
        handler.removeCallbacks(refresh);
        handler.post(refresh);
    }

    @Override protected void onPause() {
        handler.removeCallbacks(refresh);
        super.onPause();
    }
}
