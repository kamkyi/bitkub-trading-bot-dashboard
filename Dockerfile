# =============================================================================
# Dashboard image: Node build stage -> static files served by nginx.
#
# No secret is ever passed in. There is deliberately no ARG and no build-time
# environment injection: the frontend has no API key of its own, and a Bitkub
# credential must never reach a browser bundle. The API base path is a
# same-origin relative "/api", proxied by nginx to the backend container.
# =============================================================================

# ---------------------------------------------------------------- build stage
FROM node:22-alpine AS build

WORKDIR /app

# Copy manifests first so `npm ci` is cached until dependencies actually change.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# tsc -b runs as part of `npm run build`, so a type error fails the image build
# rather than shipping a broken bundle.
RUN npm run build

# --------------------------------------------------------------- runtime stage
FROM nginx:1.27-alpine AS runtime

# Drop the stock site and install ours.
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx-upgrade-map.conf /etc/nginx/conf.d/00-upgrade-map.conf
COPY security-headers.conf /etc/nginx/security-headers.conf
COPY nginx.conf /etc/nginx/conf.d/dashboard.conf

COPY --from=build /app/dist /usr/share/nginx/html

# Run unprivileged. nginx:alpine ships an `nginx` user; the master process needs
# writable temp and pid paths, so hand those over explicitly.
RUN touch /var/run/nginx.pid \
 && chown -R nginx:nginx /var/run/nginx.pid /var/cache/nginx /usr/share/nginx/html

USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
