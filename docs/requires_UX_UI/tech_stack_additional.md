# Supplemental Tech Stack

ไฟล์นี้เก็บรายละเอียดเสริมที่ไม่ได้ระบุใน `tech_stack.md` โดยเฉพาะ library / model / component ที่เป็น implementation-specific หรือ optional ในทางเทคนิค

## Local / Self-hosted LLM
- `Qwen 3.6`
  - ตัวเลือกโมเดล self-hosted หรือผ่าน provider ที่เน้นความแม่นยำและความเป็นธรรมสำหรับงาน Text-to-SQL
  - ใช้เป็นทางเลือกเสริมกับ Claude, GPT-4o, หรือ Ollama ในกรณีที่ต้องการโมเดลที่รองรับการปรับแต่งภายในองค์กร

## Python HTTP / Async Integration
- `httpx`
  - HTTP client แบบ async สำหรับ Python
  - เหมาะกับการเชื่อมต่อ External Provider Adapter, local model inference service, webhook, หรือ metadata API อย่างไม่บล็อก

- `AsyncOpenAI`
  - ตัวช่วยในการเรียก OpenAI API แบบ async
  - ลด latency เมื่อใช้งานร่วมกับ FastAPI, LangGraph และ pipeline ที่ต้องเรียก provider หลายครั้งพร้อมกัน

## LangGraph Persistence / Checkpointing
- `LangGraph PostgreSQL Checkpointer`
  - component สำหรับเก็บ state / checkpoint ของ LangGraph pipeline ลง PostgreSQL
  - ช่วยให้ pipeline recovery, retry, และ audit ทำได้แม่นยำขึ้น โดยเฉพาะกรณีงานที่มีหลาย node และ side effect

## เหตุผลที่แยกไฟล์นี้
- `tech_stack.md` ระบุ stack หลักและเหตุผลของการเลือก
- ไฟล์นี้เก็บรายละเอียดเสริมที่เป็น implementation layer หรือ library-specific
- ไม่มีการซ้ำกับรายการหลักใน `tech_stack.md`
