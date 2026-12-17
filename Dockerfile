FROM docker.io/library/node:26-alpine@sha256:df75aada7d777a1df91caffb68473c444bd6c9704280d878e6d66b4f638a58d3 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY tsconfig*.json vite.config.ts index.html ./
COPY src ./src
COPY public ./public
ARG SOURCE_COMMIT
RUN npm run build

FROM docker.io/library/golang:1.27-alpine@sha256:5f45016684b61f62471a0fb44e9f5db16a4583df2cd2897c8e601123415c124d AS server
WORKDIR /app
COPY deploy/server.go .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /server server.go

FROM scratch
COPY --from=server /server /server
COPY --from=build /app/dist /srv
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/server"]
