package cn.nexus.server.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "请输入姓名")
        @Size(max = 64, message = "姓名过长")
        String name,

        @NotBlank(message = "请输入邮箱")
        @Email(message = "邮箱格式不正确")
        String email,

        @NotBlank(message = "请输入密码")
        @Size(min = 8, max = 64, message = "密码至少 8 位")
        String password,

        @Size(max = 128, message = "组织名称过长")
        String company
) {
}