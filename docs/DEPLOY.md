# 배포

배포 대상은 public 레포 `ParkBeomMin/the-winger`의 main 브랜치다. GitHub Pages가 main 루트를 그대로 띄운다. 빌드 단계는 없다. **배포는 사용자 승인 후에만 한다.**

## 지금까지 쓴 방법 (GitHub 웹 업로드)
2026-12-03까지 git push가 아니라 GitHub 웹 업로드 화면으로 배포했다.

1. 바뀐 파일을 정리한다. 한국어판은 레포 루트, 영어판은 `en/` 폴더다.
2. 영어판을 다시 빌드한다: `node tools/i18n/build_en.js .` (레포 루트에서) → `en/`이 갱신된다.
3. 루트 파일 업로드: `https://github.com/ParkBeomMin/the-winger/upload/main`
   - 파일 입력 `#upload-manifest-files-input`에 파일을 넣고, 커밋 요약 `#commit-summary-input`에 `vX.Y.Z: 변경 요약`을 쓰고 Commit changes.
4. 영어판 업로드: `https://github.com/ParkBeomMin/the-winger/upload/main/en`, 커밋 메시지는 `vX.Y.Z: ... (en)` 형식.
5. 그림 파일이 많으면 한 번에 올리지 말고 폴더별로 나눈다 (한 번에 수십 장을 올리면 시간 초과가 났다).

## 배포 확인
- Pages 반영에 보통 1분 안팎, 길게는 5~6분 걸렸다. 그동안 라이브 파일은 이전 버전이다. Actions 탭의 pages build 상태를 본다.
- 라이브 확인: `https://parkbeommin.github.io/the-winger/index.html?t=<타임스탬프>`를 받아서 `?v=새버전`이 있는지, 바뀐 JS 파일에 새 함수나 문자열이 있는지 본다. `/en/`도 같이 확인한다.
- 폰 너비에서 바뀐 화면을 직접 열어 본다.
- 앱(Android) 빌드는 이 게임에 없다. 스냅샷 시점 기준 웹 전용이다.

## git으로 배포하려면
이 레포 루트가 Pages 루트이므로, 웹 파일을 고쳐 커밋하고 main에 push하면 배포된다. `docs/`, `tools/`, `art-src/`도 같은 레포에 있고 `.nojekyll`이 있어 Jekyll 처리 없이 그대로 올라간다. push 전에 사용자 승인을 받는다.

## 동기화
- 원본은 이 public 레포 main이다. 작업 전 `git pull`.
- 웹 업로드로 배포한 경우(세션 폴더에서 작업) 업로드 후 로컬 사본(`/Users/bmpark/.aside/u/0/repos/the-winger-2`)에서 `git pull`로 맞춘다.
