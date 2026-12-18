package cn.nexus.server.common;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/** 前端用 new Date(...) 解析，统一输出不带时区的 ISO-8601（服务器与浏览器同为 UTC+8） */
public final class TimeText {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private TimeText() {
    }

    public static String iso(LocalDateTime time) {
        return time == null ? null : FORMATTER.format(time);
    }
}