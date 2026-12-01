package com.devpulse.user.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;

@JsonIgnoreProperties(ignoreUnknown = true)
public record DeleteAccountRequest(
        @NotBlank(message = "Confirmation text is required")
        String confirmation
) {
}
