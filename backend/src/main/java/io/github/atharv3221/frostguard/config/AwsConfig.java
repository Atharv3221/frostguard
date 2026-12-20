package io.github.atharv3221.frostguard.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.polly.PollyClient;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.translate.TranslateClient;

@Configuration
public class AwsConfig {

  private final Region region;

  public AwsConfig(@Value("${frostguard.aws.region}") String region) {
    this.region = Region.of(region);
  }

  @Bean
  public TranslateClient translateClient() {
    return TranslateClient.builder()
        .region(region)
        .credentialsProvider(DefaultCredentialsProvider.builder().build())
        .build();
  }

  @Bean
  public PollyClient pollyClient() {
    return PollyClient.builder()
        .region(region)
        .credentialsProvider(DefaultCredentialsProvider.builder().build())
        .build();
  }

  @Bean
  public S3Client s3Client() {
    return S3Client.builder()
        .region(region)
        .credentialsProvider(DefaultCredentialsProvider.builder().build())
        .build();
  }

  @Bean
  public S3Presigner s3Presigner() {
    return S3Presigner.builder()
        .region(region)
        .credentialsProvider(DefaultCredentialsProvider.builder().build())
        .build();
  }
}
