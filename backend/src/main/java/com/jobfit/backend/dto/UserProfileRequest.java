package com.jobfit.backend.dto;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

import java.util.List;

public record UserProfileRequest(
        @NotNull(message = "スキルの一覧を指定してください。")
        List<@NotBlank(message = "空のスキルは指定できません。")
             @Size(max = 255, message = "各スキルは255文字以内で入力してください。") String> skills,

        @NotNull(message = "経験年数を入力してください。")
        @PositiveOrZero(message = "経験年数は0以上の整数で入力してください。")
        @JsonDeserialize(using = WholeNumberDeserializer.class)
        Integer experienceYears,

        @NotNull(message = "日本語レベルを入力してください。")
        @Pattern(regexp = "N[1-5]", message = "日本語レベルはN1からN5のいずれかを指定してください。")
        String japaneseLevel,

        @Size(max = 255, message = "希望勤務地は255文字以内で入力してください。")
        String preferredLocation,

        @Positive(message = "希望最低月給は1円以上の整数で入力してください。")
        @JsonDeserialize(using = WholeNumberDeserializer.class)
        Integer minMonthlySalary
) {
    // Reject client-supplied ownership fields without changing Jackson settings for other APIs.
    @JsonAnySetter
    public void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("指定できない項目が含まれています。");
    }
}
