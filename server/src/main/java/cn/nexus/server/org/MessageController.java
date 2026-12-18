package cn.nexus.server.org;

import cn.nexus.server.common.ApiResponse;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/org/messages")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping
    public ApiResponse<List<MessageService.MessageView>> list(@RequestParam(required = false) String kind,
                                                              @RequestParam(required = false) Boolean unreadOnly) {
        return ApiResponse.ok(messageService.list(kind, unreadOnly));
    }

    @PatchMapping("/{id}")
    public ApiResponse<MessageService.MessageView> markRead(@PathVariable String id,
                                                            @RequestBody ReadRequest request) {
        return ApiResponse.ok(messageService.markRead(id, Boolean.TRUE.equals(request.read())));
    }

    @PostMapping("/read-all")
    public ApiResponse<Integer> markAllRead() {
        return ApiResponse.ok(messageService.markAllRead());
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> remove(@PathVariable String id) {
        messageService.remove(id);
        return ApiResponse.ok();
    }

    public record ReadRequest(Boolean read) {
    }
}