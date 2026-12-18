package cn.nexus.server.common;

/**
 * 统一响应体。
 * 前端接口层兼容 { data } 包装与裸对象两种结构，这里统一走 data。
 */
public record ApiResponse<T>(int code, String message, T data) {

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(0, "ok", data);
    }

    public static ApiResponse<Void> ok() {
        return new ApiResponse<>(0, "ok", null);
    }
}