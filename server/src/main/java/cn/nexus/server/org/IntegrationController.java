package cn.nexus.server.org;

import cn.nexus.server.common.ApiResponse;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/org/integrations")
public class IntegrationController {

    private final IntegrationService integrationService;

    public IntegrationController(IntegrationService integrationService) {
        this.integrationService = integrationService;
    }

    @GetMapping
    public ApiResponse<List<IntegrationService.IntegrationView>> list() {
        return ApiResponse.ok(integrationService.list());
    }

    @PatchMapping("/{id}")
    public ApiResponse<IntegrationService.IntegrationView> toggle(@PathVariable String id,
                                                                  @RequestBody ToggleRequest request) {
        return ApiResponse.ok(integrationService.setConnected(id, Boolean.TRUE.equals(request.connected())));
    }

    public record ToggleRequest(Boolean connected) {
    }
}