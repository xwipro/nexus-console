package cn.nexus.server.config;

import cn.nexus.server.domain.SysUser;
import cn.nexus.server.mapper.SysUserMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;

/**
 * 首次启动时按 nexus.admin.* 创建管理员账号，已存在则跳过，不覆盖用户改过的密码。
 * 未配置邮箱或密码时不做任何初始化，仓库与默认配置里不含可用凭据。
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class DataSeeder {

    private final SysUserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    @Value("${nexus.admin.email:}")
    private String adminEmail;

    @Value("${nexus.admin.password:}")
    private String adminPassword;

    @Value("${nexus.admin.name:管理员}")
    private String adminName;

    @Bean
    public ApplicationRunner seedAdminAccount() {
        return args -> {
            if (!StringUtils.hasText(adminEmail) || !StringUtils.hasText(adminPassword)) {
                log.info("未配置 nexus.admin.email / nexus.admin.password，跳过初始化管理员账号");
                return;
            }
            Long exists = userMapper.selectCount(Wrappers.<SysUser>lambdaQuery().eq(SysUser::getEmail, adminEmail));
            if (exists != null && exists > 0) {
                log.info("账号已存在，跳过初始化：{}", adminEmail);
                return;
            }
            SysUser user = new SysUser();
            user.setName(adminName);
            user.setEmail(adminEmail);
            user.setPasswordHash(passwordEncoder.encode(adminPassword));
            user.setCompany("");
            user.setRole("超级管理员");
            user.setStatus(1);
            LocalDateTime now = LocalDateTime.now();
            user.setCreatedAt(now);
            user.setUpdatedAt(now);
            userMapper.insert(user);
            log.info("已创建管理员账号：{}", adminEmail);
        };
    }
}
