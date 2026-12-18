package cn.nexus.server.common;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * 业务异常：message 直接展示给用户，field 用于前端把错误挂到具体输入框。
 */
@Getter
public class BusinessException extends RuntimeException {

    private final String field;
    private final HttpStatus status;
    private final int code;

    public BusinessException(String message, String field, HttpStatus status) {
        super(message);
        this.field = field;
        this.status = status;
        this.code = status.value();
    }

    public BusinessException(String message) {
        this(message, null, HttpStatus.BAD_REQUEST);
    }

    public BusinessException(String message, String field) {
        this(message, field, HttpStatus.BAD_REQUEST);
    }

    public static BusinessException unauthorized(String message) {
        return new BusinessException(message, null, HttpStatus.UNAUTHORIZED);
    }
}