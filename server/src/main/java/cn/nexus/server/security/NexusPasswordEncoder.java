package cn.nexus.server.security;

import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * 口令哈希：新密码统一用 Argon2id（内存硬，抗 GPU/ASIC 暴力破解），
 * 历史 BCrypt 哈希仍可校验，登录时可通过 upgradeEncoding 提示升级。
 *
 * Argon2 参数取 Spring Security 默认（salt 16B、hash 32B、并行度 1、
 * 内存 16MB、迭代 2 次），约 30~60ms/次，落在可接受的登录延迟内。
 */
public class NexusPasswordEncoder implements PasswordEncoder {

    private final Argon2PasswordEncoder argon2 = Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8();

    /** 仅用于兼容历史 BCrypt（cost 10/12 都能校验，cost 只影响加密耗时） */
    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder(12);

    @Override
    public String encode(CharSequence rawPassword) {
        return argon2.encode(rawPassword);
    }

    @Override
    public boolean matches(CharSequence rawPassword, String encodedPassword) {
        if (rawPassword == null || encodedPassword == null || encodedPassword.isBlank()) {
            return false;
        }
        if (encodedPassword.startsWith("$argon2")) {
            return argon2.matches(rawPassword, encodedPassword);
        }
        if (encodedPassword.startsWith("$2a$") || encodedPassword.startsWith("$2b$")
                || encodedPassword.startsWith("$2y$")) {
            return bcrypt.matches(rawPassword, encodedPassword);
        }
        return false;
    }

    /** 旧 BCrypt 哈希在下次登录时可被平滑升级成 Argon2id */
    @Override
    public boolean upgradeEncoding(String encodedPassword) {
        return encodedPassword != null && !encodedPassword.startsWith("$argon2");
    }
}