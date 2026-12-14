#include <bits/stdc++.h>

using namespace std;

#define int long long

using LL = long long;
using VI = vector<int>;

const int kMaxN = 2e5 + 7;

int n, m;

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  cin >> n >> m;
  queue<int> q;
  for (int i = 1; i <= n; i++) {
    q.push(i);
  }
  while (!q.empty()) {
    for (int i = 1; i < m; i++) {
      int fr = q.front();
      q.pop();
      q.push(fr);
    }
    cout << q.front() << " ";
    q.pop();
  }
  return 0;
}