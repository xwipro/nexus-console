package cn.nexus.server.org;

import cn.nexus.server.common.ApiResponse;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/org/members")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping
    public ApiResponse<List<MemberService.MemberView>> list() {
        return ApiResponse.ok(memberService.list());
    }

    @PostMapping
    public ApiResponse<MemberService.MemberView> create(@RequestBody MemberService.CreateRequest request) {
        return ApiResponse.ok(memberService.create(request));
    }

    @PatchMapping("/{id}")
    public ApiResponse<MemberService.MemberView> update(@PathVariable String id,
                                                        @RequestBody MemberService.UpdateRequest request) {
        return ApiResponse.ok(memberService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> remove(@PathVariable String id) {
        memberService.remove(id);
        return ApiResponse.ok();
    }
}