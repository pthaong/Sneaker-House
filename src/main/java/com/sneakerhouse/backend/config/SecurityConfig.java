
package com.sneakerhouse.backend.config;

import com.sneakerhouse.backend.service.CustomUserDetailsService;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    DaoAuthenticationProvider authenticationProvider(
            CustomUserDetailsService users,
            PasswordEncoder encoder) {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(encoder);

        provider.setUserDetailsService(users);

        return provider;
    }

    @Bean
    AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    SecurityFilterChain filterChain(
            HttpSecurity http,
            DaoAuthenticationProvider provider,
            @Qualifier("corsConfigurationSource")
            CorsConfigurationSource cors,
            SecurityContextRepository contextRepository
    ) throws Exception {

        http.authenticationProvider(provider)
                .cors(c -> c.configurationSource(cors))

                .csrf(csrf -> csrf
                        .csrfTokenRepository(
                                CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(
                                new CsrfTokenRequestAttributeHandler())
                        .ignoringRequestMatchers("/error")
                )

                .authorizeHttpRequests(auth -> auth

                        // Cho phép preflight request
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // API Authentication
                        .requestMatchers(
                                "/api/auth/csrf",
                                "/api/auth/register",
                                "/api/auth/login",
                                "/api/auth/google",
                                "/api/auth/forgot-password",
                                "/api/auth/verify-otp",
                                "/api/auth/resend-otp",
                                "/api/auth/reset-password"
                        ).permitAll()
                        // Chỉ ADMIN được quản lý Banner
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/banners"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/banners/*"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/banners/*"
                        ).hasRole("ADMIN")
                        // Homepage: chỉ công khai phương thức GET
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/homepage",
                                "/api/homepage/**",
                                "/api/banners",
                                "/api/banners/**",
                                "/api/categories",
                                "/api/categories/**",
                                "/api/brands",
                                "/api/brands/**",
                                "/api/products",
                                "/api/products/**",
                                "/api/product-details",
                                "/api/product-details/**",
                                "/api/flash-sales",
                                "/api/flash-sales/**",
                                "/api/collections",
                                "/api/collections/**",
                                "/api/news",
                                "/api/news/**"
                        ).permitAll()
// Cho phep Spring Boot xu ly loi HTTP 404/500
.requestMatchers("/error").permitAll()
                        // Các API khác vẫn yêu cầu đăng nhập
                        .anyRequest().authenticated()
                )

                .securityContext(c ->
                        c.securityContextRepository(contextRepository))

                .sessionManagement(s ->
                        s.sessionCreationPolicy(
                                SessionCreationPolicy.IF_REQUIRED))

                .formLogin(f -> f.disable())
                .httpBasic(b -> b.disable());

        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(List.of(
                "http://localhost:3000",
                "http://localhost:5173",
                "http://localhost:5500",
                "http://127.0.0.1:5500",
                "http://localhost:5501",
                "http://127.0.0.1:5501"
        ));

        config.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
                "Content-Type",
                "X-XSRF-TOKEN",
                "X-Requested-With"
        ));

        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);

        return source;
    }
}
