// // CPH-NG 自定义路径脚本
// // 洛谷 -> .luogu-code/
// // Codeforces -> .codeforces-code/
// // AtCoder -> .atcoder-code/
// // 其他 -> .other-code/

// const process = async () => {
//   if (!workspaceFolders || workspaceFolders.length === 0) {
//     return 'No workspace folder found';
//   }

//   let folder = workspaceFolders[0].path;
//   if (workspaceFolders.length > 1) {
//     const selectedFolderName = await ui.chooseItem(
//       workspaceFolders.map((f) => f.name),
//       'Select a workspace folder to create files in',
//     );
//     if (selectedFolderName === undefined) {
//       return 'No workspace folder selected';
//     }
//     const selectedFolder = workspaceFolders.find(
//       (f) => f.name === selectedFolderName,
//     );
//     if (!selectedFolder) {
//       return 'Selected workspace folder not found';
//     }
//     folder = selectedFolder.path;
//   }

//   const ext = 'cpp';
//   const results = [];
//   logger.debug('Custom path script started', { problems });

//   for (const problem of problems) {
//     try {
//       const { name, url } = problem;
//       let filename = null;
//       let subdir = '.other-code';

//       if (url) {
//         try {
//           const u = new URL(url);
//           const isHost = (host) =>
//             u.hostname === host || u.hostname.endsWith(`.${host}`);

//           // Codeforces
//           if (isHost('codeforces.com')) {
//             subdir = '.codeforces-code';
//             const regexPatterns = [
//               /\/contest\/(\d+)\/problem\/(\w+)/,
//               /\/problemset\/problem\/(\d+)\/(\w+)/,
//               /\/gym\/(\d+)\/problem\/(\w+)/,
//             ];
//             for (const regex of regexPatterns) {
//               const match = url.match(regex);
//               if (match) {
//                 filename = `${match[1]}${match[2]}.${ext}`;
//                 logger.info('Detected Codeforces URL', { url, filename, subdir });
//                 break;
//               }
//             }
//           }

//           // 洛谷
//           if (!filename && isHost('luogu.com.cn')) {
//             subdir = '.luogu-code';
//             const match = url.match(/problem\/(\w+)/);
//             if (match) {
//               filename = `${match[1]}.${ext}`;
//               logger.info('Detected Luogu URL', { url, filename, subdir });
//             }
//           }

//           // AtCoder
//           if (!filename && isHost('atcoder.jp')) {
//             subdir = '.atcoder-code';
//             const match = url.match(/tasks\/(\w+)_(\w+)/);
//             if (match) {
//               filename = `${match[1]}${match[2]}.${ext}`;
//               logger.info('Detected AtCoder URL', { url, filename, subdir });
//             }
//           }
//         } catch (e) {
//           logger.error('URL Parsing error:', e.message);
//         }
//       }

//       if (!filename) {
//         const words = name.match(/[\p{L}]+|[0-9]+/gu);
//         const base = words ? words.join('_') : name.replace(/\W+/g, '_');
//         filename = `${base}.${ext}`;
//         logger.info('Falling back to title-based name', { name, filename, subdir });
//       }

//       // 构建完整路径：folder/subdir/filename
//       const fullPath = path.join(folder, subdir, filename);
//       logger.debug('Generated file path', { fullPath });
//       results.push(fullPath);
//     } catch (e) {
//       logger.error(
//         'Error generating filename for problem',
//         e && e.message ? e.message : e,
//       );
//       results.push(null);
//     }
//   }

//   logger.debug('Custom path script finished', { results });
//   return results;
// };
// CPH-NG 自定义路径脚本
// 洛谷 -> .luogu-code/
// Codeforces -> .codeforces-code/
// AtCoder -> .atcoder-code/
// VJudge -> .vjudge-code/
// 其他 -> .other-code/

const process = async () => {
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return 'No workspace folder found';
  }

  let folder = workspaceFolders[0].path;
  if (workspaceFolders.length > 1) {
    const selectedFolderName = await ui.chooseItem(
      workspaceFolders.map((f) => f.name),
      'Select a workspace folder to create files in',
    );
    if (selectedFolderName === undefined) {
      return 'No workspace folder selected';
    }
    const selectedFolder = workspaceFolders.find(
      (f) => f.name === selectedFolderName,
    );
    if (!selectedFolder) {
      return 'Selected workspace folder not found';
    }
    folder = selectedFolder.path;
  }

  const ext = 'cpp';
  const results = [];
  logger.debug('Custom path script started', { problems });

  for (const problem of problems) {
    try {
      const { name, url } = problem;
      let filename = null;
      let subdir = '.other-code';

      if (url) {
        try {
          const u = new URL(url);
          const isHost = (host) =>
            u.hostname === host || u.hostname.endsWith(`.${host}`);

          // VJudge（注意：要先于 Codeforces / 洛谷 / AtCoder 判断，
          // 因为 vjudge 的题目 ID 里可能含有 CodeForces / 洛谷 的字样）
          if (isHost('vjudge.net')) {
            subdir = '.vjudge-code';
            // 形如 https://vjudge.net/problem/CodeForces-1234A
            const pMatch = url.match(/\/problem\/([\w\-]+)/);
            if (pMatch) {
              filename = `${pMatch[1]}.${ext}`;
              logger.info('Detected VJudge problem URL', { url, filename, subdir });
            } else {
              // 形如 https://vjudge.net/contest/123456#problem/A
              const cMatch = url.match(/\/contest\/(\d+)#problem\/(\w+)/);
              if (cMatch) {
                filename = `contest${cMatch[1]}_${cMatch[2]}.${ext}`;
                logger.info('Detected VJudge contest URL', { url, filename, subdir });
              }
            }
          }

          // Codeforces
          if (!filename && isHost('codeforces.com')) {
            subdir = '.codeforces-code';
            const regexPatterns = [
              /\/contest\/(\d+)\/problem\/(\w+)/,
              /\/problemset\/problem\/(\d+)\/(\w+)/,
              /\/gym\/(\d+)\/problem\/(\w+)/,
            ];
            for (const regex of regexPatterns) {
              const match = url.match(regex);
              if (match) {
                filename = `${match[1]}${match[2]}.${ext}`;
                logger.info('Detected Codeforces URL', { url, filename, subdir });
                break;
              }
            }
          }

          // 洛谷
          if (!filename && isHost('luogu.com.cn')) {
            subdir = '.luogu-code';
            const match = url.match(/problem\/(\w+)/);
            if (match) {
              filename = `${match[1]}.${ext}`;
              logger.info('Detected Luogu URL', { url, filename, subdir });
            }
          }

          // AtCoder
          if (!filename && isHost('atcoder.jp')) {
            subdir = '.atcoder-code';
            const match = url.match(/tasks\/(\w+)_(\w+)/);
            if (match) {
              filename = `${match[1]}${match[2]}.${ext}`;
              logger.info('Detected AtCoder URL', { url, filename, subdir });
            }
          }
        } catch (e) {
          logger.error('URL Parsing error:', e.message);
        }
      }

      if (!filename) {
        const words = name.match(/[\p{L}]+|[0-9]+/gu);
        const base = words ? words.join('_') : name.replace(/\W+/g, '_');
        filename = `${base}.${ext}`;
        logger.info('Falling back to title-based name', { name, filename, subdir });
      }

      // 构建完整路径：folder/subdir/filename
      const fullPath = path.join(folder, subdir, filename);
      logger.debug('Generated file path', { fullPath });
      results.push(fullPath);
    } catch (e) {
      logger.error(
        'Error generating filename for problem',
        e && e.message ? e.message : e,
      );
      results.push(null);
    }
  }

  logger.debug('Custom path script finished', { results });
  return results;
};