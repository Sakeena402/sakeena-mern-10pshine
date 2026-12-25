FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=5s --retries=12 \
  CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1
