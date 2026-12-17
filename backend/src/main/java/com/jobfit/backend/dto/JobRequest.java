package com.jobfit.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

import java.util.List;

public record JobRequest(
        @NotBlank(message = "会社名を入力してください。")
        @Size(max = 255, message = "会社名は255文字以内で入力してください。")
        String companyName,

        @NotBlank(message = "職種を入力してください。")
        @Size(max = 255, message = "職種は255文字以内で入力してください。")
        String title,

        @NotBlank(message = "勤務地を入力してください。")
        @Size(max = 255, message = "勤務地は255文字以内で入力してください。")
        String location,

        @NotNull(message = "月給を入力してください。")
        @Positive(message = "月給は1円以上で入力してください。")
        @JsonDeserialize(using = WholeNumberDeserializer.class)
        Integer salary,

        @NotNull(message = "必要な経験年数を入力してください。")
        @PositiveOrZero(message = "必要な経験年数は0年以上で入力してください。")
        @JsonDeserialize(using = WholeNumberDeserializer.class)
        Integer requiredExperience,

        @NotBlank(message = "日本語レベルを入力してください。")
        @Size(max = 255, message = "日本語レベルは255文字以内で入力してください。")
        String japaneseLevel,

        @NotEmpty(message = "必須スキルを1つ以上入力してください。")
        List<@NotBlank(message = "空のスキルは指定できません。")
             @Size(max = 255, message = "各スキルは255文字以内で入力してください。") String> requiredSkills
) {
}
