package com.manns.api.exception;

import java.time.OffsetDateTime;
import java.util.Map;

public record ApiErrorResponse(
    int status,
    String error,
    String message,
    Map<String, String> fieldErrors,
    OffsetDateTime timestamp
) {
}
