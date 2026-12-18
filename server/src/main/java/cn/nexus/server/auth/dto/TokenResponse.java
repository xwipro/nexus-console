package cn.nexus.server.auth.dto;

/** 登录/刷新只回令牌本身，用户资料走 /api/auth/me */
public record TokenResponse(String accessToken, String tokenType, long expiresIn) {

    public static TokenResponse bearer(String accessToken, long expiresInSeconds) {
        return new TokenResponse(accessToken, "Bearer", expiresInSeconds);
    }
}