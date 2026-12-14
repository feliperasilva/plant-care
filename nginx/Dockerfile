FROM nginxinc/nginx-unprivileged:1.27-alpine

ENV PORT=8080
ENV BACKEND_UPSTREAM=backend:3000
ENV FRONTEND_UPSTREAM=frontend:8081

COPY templates/default.conf.template /etc/nginx/templates/default.conf.template

USER 101

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/nginx-health" >/dev/null || exit 1
