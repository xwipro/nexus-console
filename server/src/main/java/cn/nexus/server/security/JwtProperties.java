package cn.nexus.server.security;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@Data
@ConfigurationProperties(prefix = "nexus.jwt")
public class JwtProperties {

    /** HS256 密钥，至少 32 字节 */
    private String secret;

    /** 访问令牌有效期，短一点，泄露了影响面也小 */
    private Duration accessTtl = Duration.ofMinutes(15);

    /** 刷新令牌有效期 */
    private Duration refreshTtl = Duration.ofDays(30);

    private String refreshCookieName = "nexus_refresh";

    private boolean cookieSecure = false;
}