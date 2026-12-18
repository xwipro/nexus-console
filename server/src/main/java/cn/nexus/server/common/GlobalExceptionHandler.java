package cn.nexus.server.common;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<Map<String, Object>> handleBusiness(BusinessException ex, HttpServletRequest request) {
        return build(ex.getStatus(), ex.getMessage(), ex.getField(), request);
    }

    /** @Valid 校验失败：取第一条字段错误，字段名原样回传，前端能直接定位输入框 */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex,
                                                               HttpServletRequest request) {
        FieldError error = ex.getBindingResult().getFieldError();
        String field = error == null ? null : error.getField();
        String message = error == null ? "请求参数不合法" : error.getDefaultMessage();
        return build(HttpStatus.BAD_REQUEST, message, field, request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex, HttpServletRequest request) {
        log.error("未处理异常 {} {}", request.getMethod(), request.getRequestURI(), ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "服务暂时不可用，请稍后再试", null, request);
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatus status, String message, String field,
                                                      HttpServletRequest request) {
        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("code", status.value());
        body.put("message", message);
        if (field != null) {
            body.put("field", field);
        }
        body.put("path", request.getRequestURI());
        return ResponseEntity.status(status).body(body);
    }
}