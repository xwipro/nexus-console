package cn.nexus.server.common;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 少量 JSON 字段（消息正文、审计附加信息）的读写。
 * Boot 4 使用 Jackson 3（tools.jackson），这里单独持有实例，避免和 MVC 的转换器耦合。
 */
public final class JsonText {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private JsonText() {
    }

    public static String write(Object value) {
        return MAPPER.writeValueAsString(value);
    }

    @SuppressWarnings("unchecked")
    public static List<String> toStringList(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            List<Object> raw = MAPPER.readValue(json, List.class);
            List<String> result = new ArrayList<>(raw.size());
            for (Object item : raw) {
                result.add(String.valueOf(item));
            }
            return result;
        } catch (Exception ex) {
            return List.of(json);
        }
    }

    @SuppressWarnings("unchecked")
    public static Map<String, String> toStringMap(String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            Map<String, Object> raw = MAPPER.readValue(json, Map.class);
            Map<String, String> result = new LinkedHashMap<>();
            raw.forEach((key, value) -> result.put(key, value == null ? "" : String.valueOf(value)));
            return result;
        } catch (Exception ex) {
            return Map.of();
        }
    }
}