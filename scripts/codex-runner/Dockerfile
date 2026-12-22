FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install -g @openai/codex@0.179.0 && codex exec --help >/dev/null
COPY run.sh /run.sh
ENV HOME=/home/node CODEX_HOME=/home/node/.codex
USER node
WORKDIR /tmp
ENTRYPOINT ["/bin/sh", "/run.sh"]
