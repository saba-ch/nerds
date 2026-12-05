FROM node:26-trixie-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends bash ca-certificates curl git jq procps python3 ripgrep \
  && rm -rf /var/lib/apt/lists/*

USER node
RUN mkdir /home/node/workspace
WORKDIR /home/node/workspace
