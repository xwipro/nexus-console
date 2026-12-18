package cn.nexus.server.common;

import cn.nexus.server.domain.OrgMember;
import cn.nexus.server.domain.SysUser;
import cn.nexus.server.mapper.OrgMemberMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * 当前登录者在组织内的身份。
 * 认证主体是 sys_user，业务权限以 org_member.role 为准（成员管理页改的就是它）。
 */
@Component
public class CurrentMember {

    private final OrgMemberMapper memberMapper;

    public CurrentMember(OrgMemberMapper memberMapper) {
        this.memberMapper = memberMapper;
    }

    public SysUser principal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof SysUser user)) {
            throw BusinessException.unauthorized("登录已过期，请重新登录");
        }
        return user;
    }

    public OrgMember require() {
        OrgMember member = peek();
        if (member == null) {
            throw new BusinessException("当前账号不在该组织的成员列表中", null, HttpStatus.FORBIDDEN);
        }
        return member;
    }

    public OrgMember peek() {
        SysUser user = principal();
        return memberMapper.selectOne(Wrappers.<OrgMember>lambdaQuery()
                .eq(OrgMember::getEmail, user.getEmail())
                .eq(OrgMember::getDeleted, 0)
                .last("limit 1"));
    }

    /** 写操作仅 owner / admin 可执行 */
    public OrgMember requireAdmin() {
        OrgMember member = require();
        if (!"owner".equals(member.getRole()) && !"admin".equals(member.getRole())) {
            throw new BusinessException("只有所有者或管理员可以执行该操作", null, HttpStatus.FORBIDDEN);
        }
        return member;
    }

    public boolean isOwner(OrgMember member) {
        return "owner".equals(member.getRole());
    }
}