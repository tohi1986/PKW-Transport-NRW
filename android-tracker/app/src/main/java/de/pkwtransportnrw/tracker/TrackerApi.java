package de.pkwtransportnrw.tracker;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import javax.net.ssl.HttpsURLConnection;

final class TrackerApi {
    private static final String BASE_URL = "https://pkw-location-api.pkw-transport-nrw.workers.dev";
    private static final int TIMEOUT_MS = 7_000;
    private static final int MAX_RESPONSE_BYTES = 16_384;
    private final String token;

    TrackerApi(String token) {
        this.token = token;
    }

    private JSONObject post(String path, JSONObject body) throws Exception {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(BASE_URL + path).openConnection();
        try {
            connection.setRequestMethod("POST");
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(TIMEOUT_MS);
            connection.setReadTimeout(TIMEOUT_MS);
            connection.setRequestProperty("Authorization", "Bearer " + token);
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setDoOutput(true);
            byte[] data = body.toString().getBytes(StandardCharsets.UTF_8);
            connection.setFixedLengthStreamingMode(data.length);
            try (OutputStream output = connection.getOutputStream()) {
                output.write(data);
            }
            int status = connection.getResponseCode();
            if (status != 200) throw new ApiException(status);

            try (InputStream input = connection.getInputStream();
                 ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[1024];
                int read;
                while ((read = input.read(buffer)) != -1) {
                    if (output.size() + read > MAX_RESPONSE_BYTES) throw new IOException("Response too large");
                    output.write(buffer, 0, read);
                }
                return new JSONObject(new String(output.toByteArray(), StandardCharsets.UTF_8));
            }
        } finally {
            connection.disconnect();
        }
    }

    String start() throws Exception {
        JSONObject response = post("/tracking/start", new JSONObject());
        if (!"started".equals(response.optString("status"))) throw new IOException("Unexpected start response");
        String session = response.getString("session_id");
        if (!session.matches("[0-9a-fA-F-]{36}")) throw new IOException("Invalid session");
        return session;
    }

    void update(String sessionId, double latitude, double longitude, float accuracy, long recordedAt) throws Exception {
        JSONObject body = new JSONObject()
                .put("session_id", sessionId)
                .put("latitude", latitude)
                .put("longitude", longitude)
                .put("accuracy_m", accuracy)
                .put("recorded_at", recordedAt);
        if (!"updated".equals(post("/location", body).optString("status"))) {
            throw new IOException("Unexpected location response");
        }
    }

    void stop(String sessionId) throws Exception {
        JSONObject body = new JSONObject().put("session_id", sessionId);
        if (!"stopped".equals(post("/tracking/stop", body).optString("status"))) {
            throw new IOException("Unexpected stop response");
        }
    }

    static final class ApiException extends IOException {
        final int status;
        ApiException(int status) {
            super("HTTP " + status);
            this.status = status;
        }
    }
}
