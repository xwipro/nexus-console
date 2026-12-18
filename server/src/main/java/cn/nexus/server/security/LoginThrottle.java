package cn.nexus.server.security;

import cn.nexus.server.common.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 登录 / 重置口令的失败频次限制。
 *
 * 现在是进程内实现（单实例够用、零依赖）。多实例部署或要跨重启保留时，
 * 只需把这三个 Map 换成 Redis 的 INCR + EXPIRE，对外方法不用动。
 */
@Component
public class LoginThrottle {

    /** 单账号：15 分钟内最多 5 次失败 */
    private static final int ACCOUNT_LIMIT = 5;
    private static final Duration ACCOUNT_WINDOW = Duration.ofMinutes(15);

    /** 单 IP：15 分钟内最多 20 次失败 */
    private static final int IP_LIMIT = 20;
    private static final Duration IP_WINDOW = Duration.ofMinutes(15);

    /** 单 IP 触发「忘记密码」：1 小时最多 5 次，避免被当成发信机 */
    private static final int RESET_LIMIT = 5;
    private static final Duration RESET_WINDOW = Duration.ofHours(1);

    private final Map<String, Counter> accounts = new ConcurrentHashMap<>();
    private final Map<String, Counter> ipFailures = new ConcurrentHashMap<>();
    private final Map<String, Counter> resetCalls = new ConcurrentHashMap<>();

    public void assertLoginAllowed(String email, String ip) {
        long wait = Math.max(
                waitSeconds(accounts.get(email), ACCOUNT_LIMIT),
                waitSeconds(ipFailures.get(ip), IP_LIMIT)
        );
        if (wait > 0) {
            throw tooMany(wait);
        }
    }

    public void onLoginFailure(String email, String ip) {
        hit(accounts, email, ACCOUNT_WINDOW);
        hit(ipFailures, ip, IP_WINDOW);
    }

    public void onLoginSuccess(String email, String ip) {
        accounts.remove(email);
        ipFailures.remove(ip);
    }

    public void assertResetAllowed(String ip) {
        long wait = waitSeconds(resetCalls.get(ip), RESET_LIMIT);
        if (wait > 0) {
            throw tooMany(wait);
        }
        hit(resetCalls, ip, RESET_WINDOW);
    }

    private long waitSeconds(Counter counter, int limit) {
        if (counter == null || counter.expired() || counter.hits() < limit) {
            return 0;
        }
        return Math.max(1, (counter.expiresAt() - System.currentTimeMillis()) / 1000);
    }

    private void hit(Map<String, Counter> map, String key, Duration window) {
        map.compute(key, (k, existing) -> {
            long now = System.currentTimeMillis();
            if (existing == null || existing.expired()) {
                return new Counter(1, now + window.toMillis());
            }
            return new Counter(existing.hits() + 1, existing.expiresAt());
        });
    }

    private BusinessException tooMany(long waitSeconds) {
        long minutes = Math.max(1, (waitSeconds + 59) / 60);
        return new BusinessException(
                "尝试次数过多，请 " + minutes + " 分钟后再试",
                null,
                HttpStatus.TOO_MANY_REQUESTS
        );
    }

    private record Counter(int hits, long expiresAt) {
        boolean expired() {
            return System.currentTimeMillis() > expiresAt;
        }
    }
}