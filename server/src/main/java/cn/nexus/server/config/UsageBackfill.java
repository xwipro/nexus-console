package cn.nexus.server.config;

import cn.nexus.server.domain.AiUsageDaily;
import cn.nexus.server.mapper.AiUsageDailyMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDate;
import java.util.List;

/**
 * 演示用量数据是「按安装当天」写进库的，隔天再看 14 天曲线就会从左边一直断。
 * 启动时如果最新一天早于今天，就把整段日期整体平移，保持曲线连续。
 * 只动 ai_usage_daily 这张纯演示表，不碰真实业务数据。
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class UsageBackfill {

    private final AiUsageDailyMapper usageMapper;

    @Bean
    public ApplicationRunner shiftDemoUsage() {
        return args -> {
            List<AiUsageDaily> rows = usageMapper.selectList(
                    Wrappers.<AiUsageDaily>lambdaQuery().orderByAsc(AiUsageDaily::getDay));
            if (rows.isEmpty()) {
                return;
            }
            LocalDate newest = rows.get(rows.size() - 1).getDay();
            LocalDate today = LocalDate.now();
            long delta = today.toEpochDay() - newest.toEpochDay();
            if (delta <= 0) {
                return;
            }

            usageMapper.delete(Wrappers.<AiUsageDaily>lambdaQuery());
            for (AiUsageDaily row : rows) {
                AiUsageDaily shifted = new AiUsageDaily();
                shifted.setDay(row.getDay().plusDays(delta));
                shifted.setTokens(row.getTokens());
                shifted.setCost(row.getCost());
                usageMapper.insert(shifted);
            }
            log.info("演示用量数据已平移 {} 天，最新日期对齐到 {}", delta, today);
        };
    }
}