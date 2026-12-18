package cn.nexus.server.security;

import cn.nexus.server.common.BusinessException;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * 服务端口令策略：长度、常见弱口令、与邮箱相关的口令、字符种类。
 * 前端校验只负责体验，判定权在这里。
 */
public final class PasswordPolicy {

    private static final int MIN_LENGTH = 8;
    private static final int MAX_LENGTH = 64;

    private static final Set<String> COMMON_PASSWORDS = Set.of(
            "password", "password1", "password123", "passw0rd", "p@ssw0rd",
            "12345678", "123456789", "1234567890", "87654321", "11111111",
            "qwertyui", "qwerty123", "abc12345", "iloveyou", "admin123",
            "letmein1", "welcome1", "sunshine", "monkey123", "dragon123",
            "nexus2026", "nexus123", "changgong"
    );

    private PasswordPolicy() {
    }

    public static void validate(String password, String email) {
        if (password == null || password.length() < MIN_LENGTH) {
            throw new BusinessException("密码至少 8 位", "password");
        }
        if (password.length() > MAX_LENGTH) {
            throw new BusinessException("密码最多 64 位", "password");
        }

        String lower = password.toLowerCase(Locale.ROOT);
        if (COMMON_PASSWORDS.contains(lower)) {
            throw new BusinessException("这个密码太常见了，换一个", "password");
        }

        String localPart = email == null ? "" : email.split("@")[0].toLowerCase(Locale.ROOT);
        if (localPart.length() >= 3 && lower.contains(localPart)) {
            throw new BusinessException("密码不要包含邮箱前缀", "password");
        }

        if (isSingleRepeatedChar(lower) || isSequential(lower)) {
            throw new BusinessException("密码过于简单，请混合字母、数字或符号", "password");
        }

        if (characterClasses(password) < 2) {
            throw new BusinessException("密码需至少包含字母、数字、符号中的两类", "password");
        }
    }

    private static int characterClasses(String password) {
        boolean lower = false;
        boolean upper = false;
        boolean digit = false;
        boolean symbol = false;
        for (char c : password.toCharArray()) {
            if (Character.isLowerCase(c)) lower = true;
            else if (Character.isUpperCase(c)) upper = true;
            else if (Character.isDigit(c)) digit = true;
            else symbol = true;
        }
        int classes = 0;
        if (lower || upper) classes++;
        if (digit) classes++;
        if (symbol) classes++;
        return classes;
    }

    private static boolean isSingleRepeatedChar(String password) {
        return password.chars().distinct().count() == 1;
    }

    private static boolean isSequential(String password) {
        List<String> sequences = List.of("0123456789", "abcdefghijklmnopqrstuvwxyz", "qwertyuiop", "asdfghjkl");
        for (String seq : sequences) {
            if (seq.contains(password)) {
                return true;
            }
        }
        return false;
    }
}