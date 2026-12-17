package com.jobfit.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.CodePointLength;

import java.util.Locale;

public record RegisterRequest(
        @NotBlank(message = "名前を入力してください。")
        @CodePointLength(max = 100, message = "名前は100文字以内で入力してください。")
        String name,

        @NotBlank(message = "メールアドレスを入力してください。")
        @Email(message = "有効なメールアドレスを入力してください。")
        @Size(max = 255, message = "メールアドレスは255文字以内で入力してください。")
        String email,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        @NotBlank(message = "パスワードを入力してください。")
        @CodePointLength(min = 15, max = 128, message = "パスワードは15文字以上128文字以内で入力してください。")
        String password
) {
    public RegisterRequest {
        if (email != null) {
            email = email.strip().toLowerCase(Locale.ROOT);
        }
    }

    @Override
    public String toString() {
        return "RegisterRequest[redacted]";
    }
}
