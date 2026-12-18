package cn.nexus.server.org;

import cn.nexus.server.common.BusinessException;
import cn.nexus.server.common.CurrentMember;
import cn.nexus.server.common.JsonText;
import cn.nexus.server.common.TimeText;
import cn.nexus.server.domain.Message;
import cn.nexus.server.mapper.MessageMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MessageService {

    private final MessageMapper messageMapper;
    private final CurrentMember currentMember;

    public MessageService(MessageMapper messageMapper, CurrentMember currentMember) {
        this.messageMapper = messageMapper;
        this.currentMember = currentMember;
    }

    @Transactional(readOnly = true)
    public List<MessageView> list(String kind, Boolean unreadOnly) {
        currentMember.require();
        return messageMapper.selectList(Wrappers.<Message>lambdaQuery()
                        .eq(Message::getDeleted, 0)
                        .eq(kind != null && !kind.isBlank(), Message::getKind, kind)
                        .eq(Boolean.TRUE.equals(unreadOnly), Message::getReadFlag, Boolean.FALSE)
                        .orderByDesc(Message::getCreatedAt))
                .stream()
                .map(MessageView::from)
                .toList();
    }

    @Transactional
    public MessageView markRead(String id, boolean read) {
        currentMember.require();
        Message message = requireMessage(id);

        Message patch = new Message();
        patch.setId(id);
        patch.setReadFlag(read);
        messageMapper.updateById(patch);

        return MessageView.from(requireMessage(id));
    }

    @Transactional
    public int markAllRead() {
        currentMember.require();
        return messageMapper.update(null, Wrappers.<Message>lambdaUpdate()
                .eq(Message::getDeleted, 0)
                .eq(Message::getReadFlag, Boolean.FALSE)
                .set(Message::getReadFlag, Boolean.TRUE));
    }

    @Transactional
    public void remove(String id) {
        currentMember.require();
        requireMessage(id);

        Message patch = new Message();
        patch.setId(id);
        patch.setDeleted(1);
        messageMapper.updateById(patch);
    }

    private Message requireMessage(String id) {
        Message message = messageMapper.selectById(id);
        if (message == null || Integer.valueOf(1).equals(message.getDeleted())) {
            throw new BusinessException("消息不存在", null, HttpStatus.NOT_FOUND);
        }
        return message;
    }

    public record MessageView(String id, String kind, String title, List<String> body, String createdAt,
                              boolean read, String actor, Link link) {

        static MessageView from(Message message) {
            Link link = message.getLinkTo() == null || message.getLinkTo().isBlank()
                    ? null
                    : new Link(message.getLinkLabel(), message.getLinkTo());
            return new MessageView(
                    message.getId(),
                    message.getKind(),
                    message.getTitle(),
                    JsonText.toStringList(message.getBody()),
                    TimeText.iso(message.getCreatedAt()),
                    Boolean.TRUE.equals(message.getReadFlag()),
                    message.getActor(),
                    link);
        }
    }

    public record Link(String label, String to) {
    }
}