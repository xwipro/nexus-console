package cn.nexus.server.org;

import cn.nexus.server.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/org/policy")
public class PolicyController {

    private final PolicyService policyService;

    public PolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping
    public ApiResponse<Map<String, Map<String, Boolean>>> get() {
        return ApiResponse.ok(policyService.get());
    }

    @PutMapping
    public ApiResponse<Map<String, Map<String, Boolean>>> save(@RequestBody Map<String, Map<String, Boolean>> input) {
        return ApiResponse.ok(policyService.save(input));
    }
}