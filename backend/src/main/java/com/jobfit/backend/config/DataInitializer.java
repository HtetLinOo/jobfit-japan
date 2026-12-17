package com.jobfit.backend.config;

import com.jobfit.backend.entity.Job;
import com.jobfit.backend.repository.JobRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final JobRepository jobRepository;

    public DataInitializer(JobRepository jobRepository) {
        this.jobRepository = jobRepository;
    }

    @Override
    public void run(String... args) {
        long before = jobRepository.count();

        if (before == 0) {
            jobRepository.saveAll(List.of(
                    new Job(
                            "株式会社青葉リンクシステムズ",
                            "バックエンドエンジニア",
                            "東京都渋谷区",
                            350_000,
                            2,
                            "N2",
                            List.of("Java", "Spring Boot", "PostgreSQL")
                    ),
                    new Job(
                            "なにわウェブデザイン株式会社",
                            "フロントエンドエンジニア",
                            "大阪府大阪市北区",
                            300_000,
                            1,
                            "N3",
                            List.of("React", "TypeScript", "Tailwind CSS")
                    ),
                    new Job(
                            "株式会社みなとクラウド技研",
                            "クラウドエンジニア",
                            "神奈川県横浜市西区",
                            450_000,
                            3,
                            "N2",
                            List.of("AWS", "Linux", "Terraform")
                    )
            ));
        }

        long after = jobRepository.count();
        log.info("JobFit seed: before={}, after={}", before, after);
    }
}
