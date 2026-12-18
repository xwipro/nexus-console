package cn.nexus.server.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "请输入邮箱")
        @Email(message = "邮箱格式不正确")
        String email,

        @NotBlank(message = "请输入密码")
        String password,

        /** 记住我：决定刷新令牌是会话 Cookie 还是 30 天持久 Cookie */
        Boolean remember
) {
}