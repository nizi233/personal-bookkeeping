# 声明伪目标，防止目录里恰好有同名文件导致冲突
.PHONY: dev sync

# 启动后端开发服务器（在任意目录加 -C 或直接在根目录运行 make dev）
dev:
	cd backend && uv run fastapi dev app/main.py

# 同步后端依赖
sync:
	cd backend && uv sync
