package io.github.brunoruandecastro.librian;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class LibrianApplication {

	public static void main(String[] args) {
		SpringApplication.run(LibrianApplication.class, args);
	}

}
