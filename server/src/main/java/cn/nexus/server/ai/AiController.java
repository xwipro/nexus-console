package cn.nexus.server.ai;

import cn.nexus.server.common.ApiResponse;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/org/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @GetMapping("/providers")
    public ApiResponse<List<AiService.ProviderView>> providers() {
        return ApiResponse.ok(aiService.listProviders());
    }

    @PostMapping("/providers")
    public ApiResponse<AiService.ProviderView> createProvider(
            @RequestBody AiService.CreateProviderRequest request) {
        return ApiResponse.ok(aiService.createProvider(request));
    }

    @PatchMapping("/providers/{id}")
    public ApiResponse<AiService.ProviderView> toggleProvider(@PathVariable String id,
                                                              @RequestBody Map<String, Boolean> body) {
        return ApiResponse.ok(aiService.setProviderEnabled(id, Boolean.TRUE.equals(body.get("enabled"))));
    }

    @PutMapping("/providers/{id}/key")
    public ApiResponse<AiService.ProviderView> updateKey(@PathVariable String id,
                                                         @RequestBody Map<String, String> body) {
        return ApiResponse.ok(aiService.updateProviderKey(id, body.get("secret")));
    }

    @DeleteMapping("/providers/{id}")
    public ApiResponse<Void> deleteProvider(@PathVariable String id) {
        aiService.deleteProvider(id);
        return ApiResponse.ok();
    }

    @GetMapping("/models")
    public ApiResponse<List<AiService.ModelView>> models() {
        return ApiResponse.ok(aiService.listModels());
    }

    @PostMapping("/models")
    public ApiResponse<AiService.ModelView> createModel(@RequestBody AiService.CreateModelRequest request) {
        return ApiResponse.ok(aiService.createModel(request));
    }

    @PatchMapping("/models/{id}")
    public ApiResponse<List<AiService.ModelView>> toggleModel(@PathVariable String id,
                                                              @RequestBody Map<String, Boolean> body) {
        return ApiResponse.ok(aiService.setModelEnabled(id, Boolean.TRUE.equals(body.get("enabled"))));
    }

    @DeleteMapping("/models/{id}")
    public ApiResponse<Void> deleteModel(@PathVariable String id) {
        aiService.deleteModel(id);
        return ApiResponse.ok();
    }

    @GetMapping("/quota")
    public ApiResponse<AiService.QuotaView> quota() {
        return ApiResponse.ok(aiService.getQuota());
    }

    @PutMapping("/quota")
    public ApiResponse<AiService.QuotaView> saveQuota(@RequestBody AiService.QuotaView request) {
        return ApiResponse.ok(aiService.saveQuota(request));
    }

    @GetMapping("/usage")
    public ApiResponse<List<AiService.UsageView>> usage(@RequestParam(required = false) String range) {
        return ApiResponse.ok(aiService.usage(range));
    }
}