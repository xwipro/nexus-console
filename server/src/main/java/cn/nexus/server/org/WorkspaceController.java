package cn.nexus.server.org;

import cn.nexus.server.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/org/workspace")
public class WorkspaceController {

    private final WorkspaceService workspaceService;

    public WorkspaceController(WorkspaceService workspaceService) {
        this.workspaceService = workspaceService;
    }

    @GetMapping
    public ApiResponse<WorkspaceService.WorkspaceView> get() {
        return ApiResponse.ok(workspaceService.get());
    }

    @PutMapping
    public ApiResponse<WorkspaceService.WorkspaceView> save(@RequestBody WorkspaceService.SaveRequest request) {
        return ApiResponse.ok(workspaceService.save(request));
    }
}