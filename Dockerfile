# jun-hub — 빌드 단계 없음. 정적 파일을 nginx에 복사하는 것만.
FROM nginx:alpine

# nginx 기본 설정 교체 (루트=CV, /hub/=허브)
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 허브 (React + htm + 바닐라 도구들)
COPY hub/ /usr/share/nginx/html/hub/

# CV — 기존 jun-cv-site 컨테이너의 빌드 결과물 그대로 (외부에서 복사됨)
COPY cv/ /usr/share/nginx/html/cv/

EXPOSE 80
