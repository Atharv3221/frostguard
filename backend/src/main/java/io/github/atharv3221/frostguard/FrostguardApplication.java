package io.github.atharv3221.frostguard;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FrostguardApplication {

	public static void main(String[] args) {
		SpringApplication.run(FrostguardApplication.class, args);
	}

}
