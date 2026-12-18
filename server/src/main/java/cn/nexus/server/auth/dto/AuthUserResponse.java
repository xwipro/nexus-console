package cn.nexus.server.auth.dto;

import cn.nexus.server.domain.SysUser;

/** 对外暴露的用户信息，字段与前端 AuthUser 一一对应 */
public record AuthUserResponse(
        String id,
        String name,
        String email,
        String company,
        String role
) {

    public static AuthUserResponse from(SysUser user) {
        return new AuthUserResponse(
                String.valueOf(user.getId()),
                user.getName(),
                user.getEmail(),
                user.getCompany(),
                user.getRole()
        );
    }
}