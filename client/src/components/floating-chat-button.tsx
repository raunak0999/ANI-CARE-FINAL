import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FloatingChatButton() {
  const scrollToChat = () => {
    const element = document.getElementById('chatbot');
    if (element) {
      element.scrollIntoView({ behavior: 'auto' });
    }
  };

  return (
    <div className="floating-chat">
      <Button
        aria-label="Open pet care chat" onClick={scrollToChat}
        size="lg"
        className="bg-primary text-white rounded-full w-14 h-14 p-0 shadow-lg hover:bg-orange-600 transition-all hover:scale-105"
      >
        <MessageCircle className="w-6 h-6" />
      </Button>
    </div>
  );
}
