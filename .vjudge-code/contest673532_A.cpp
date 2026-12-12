#include <bits/stdc++.h>

using namespace std;

#define int long long

#define debug(x) #x << " " << x

using LL = long long;
using VI = vector<int>;

const int kMaxN = 2e5 + 7;

int x, tot = 0, vis[kMaxN];
pair<int, int> a[kMaxN];

void dfs(int now) {
  // cout << debug(now) << "\n";
  if (now > x) {
    return;
  }
  bool e1 = 0, e2 = 0;
  if (vis[a[now].first] == 0) {
    e1 = 1;
    vis[a[now].first] = 1;
    dfs(now + 1);
    vis[a[now].first] = 0;
  }
  if (vis[a[now].second] == 0) {
    e2 = 1;
    vis[a[now].second] = 1;
    dfs(now + 1);
    vis[a[now].second] = 0;
  }
  if (!e1 && !e2) {
    return;
  }
  if (now == x) {
    tot++;
  }
}

signed main() {
  ios::sync_with_stdio(0), cin.tie(0);
  cin >> x;
  for (int i = 1; i <= x; i++) {
    cin >> a[i].first >> a[i].second;
  }
  dfs(1);
  cout << tot;
  return 0;
}