# Changesets

이 폴더는 [changesets](https://github.com/changesets/changesets)로 버전과
체인지로그를 관리합니다.

변경 사항을 추가하려면:

```sh
pnpm changeset
```

버전과 체인지로그 반영:

```sh
pnpm changeset version
```

게시는 `packages/sdk`에서 실행합니다:

```sh
pnpm publish
```

> workspace 프로토콜(`workspace:^`)이 실제 버전으로 치환되도록 반드시 pnpm으로
> 게시하세요 (`npm publish` 직접 사용 금지).
