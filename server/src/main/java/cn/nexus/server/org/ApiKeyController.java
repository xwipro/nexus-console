package cn.nexus.server.org;

import cn.nexus.server.common.ApiResponse;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/org/api-keys")
public class ApiKeyController {

    private final ApiKeyService apiKeyService;

    public ApiKeyController(ApiKeyService apiKeyService) {
        this.apiKeyService = apiKeyService;
    }

    @GetMapping
    public ApiResponse<List<ApiKeyService.KeyView>> list() {
        return ApiResponse.ok(apiKeyService.list());
    }

    @PostMapping
    public ApiResponse<ApiKeyService.CreatedKeyView> create(@RequestBody ApiKeyService.CreateRequest request) {
        return ApiResponse.ok(apiKeyService.create(request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> revoke(@PathVariable String id) {
        apiKeyService.revoke(id);
        return ApiResponse.ok();
    }
}