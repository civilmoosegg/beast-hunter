// optimal play, units of 100. V[ha][hd][ba][bd][r] = attacker win prob; r: defender recovering (no strike)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
int HP=40,CAP,HALF,SH,FREE; static float *V;
#define I(a,b,c,d,r) (((((a)*41+(b))*41+(c))*41+(d))*2+(r))
static double nxt(int ha,int hd,int ba,int bd,int r){ if(hd<=0)return 1; if(ha<=0)return 0; return 1-V[I(hd,ha,bd,ba,r)]; }
static int AD,AS,PF,SHV,OD,OS,BD,BB,BR,PH,MINH,ST;
static double mx(double a,double b){return a>b?a:b;}
static int br;
static void take(int*bt,int*bf,int*hf,int n){int x=n<*bf?n:*bf;*bt+=x;*bf-=x;br=0;if(*bf<=0){br=1;*hf-=BD;*bt+=BB;*bf=BR;}if(*bt>CAP)*bt=CAP;}
static int CA,CH,CO,CP,CD,CS;
typedef struct{int ha,hd,ba,bd,r,brk;}O;
static int okA(int i,int b){return i==1?b>=CH:i==2?b>=CO:1;}
static int okD(int j,int b){return j==0?b>=CP:j==2?b>=CS:1;}
static O out(int ha,int hd,int ba,int bd,int i,int j){O o={ha,hd,ba,bd,0,0};br=0;
 int c[3]={CA,CH,CO},d[3]={CP,CD,CS};
 int aw=(i==0&&j==2)||(i==1&&j==1)||(i==2&&j==0);
 if(i==0&&j==0)return o;
 if(i==1&&j==1){o.hd-=ba;o.ba=PH;o.bd=o.bd>CD?o.bd-CD:1;return o;}
 if(!aw){take(&o.bd,&o.ba,&o.ha,c[i]);if(j==1)o.bd=o.bd>CD?o.bd-CD:1;o.brk=br;return o;}
 take(&o.ba,&o.bd,&o.hd,d[j]);o.brk=br;
 if(i==2&&o.hd>0){O p=o,q=o;take(&p.ba,&p.bd,&p.hd,CA);p.brk+=br;if(o.ba>=CH){q.hd-=o.ba;q.ba=PH;if(nxt(q.ha,q.hd,q.ba,q.bd,0)>nxt(p.ha,p.hd,p.ba,p.bd,0))return q;}return p;}
 return o;}
static void cell(int ha,int hd,int ba,int bd,double M[3][3]){for(int i=0;i<3;i++)for(int j=0;j<3;j++){O o=out(ha,hd,ba,bd,i,j);M[i][j]=nxt(o.ha,o.hd,o.ba,o.bd,0);if(!okD(j,bd))M[i][j]=2;if(!okA(i,ba))M[i][j]=-1;}}
static double sol(double M[3][3],int nc,double*p,double*q){ // enumerate square supports
 for(int k=1;k<=nc;k++)for(int rs=1;rs<8;rs++)if(__builtin_popcount(rs)==k)for(int cs=1;cs<(1<<nc);cs++)if(__builtin_popcount(cs)==k){
  int R[3],C[3],a=0,b=0;for(int i=0;i<3;i++){if(rs>>i&1)R[a++]=i;if(cs>>i&1)C[b++]=i;}
  double X[2][3];int ok=1;double v=0;
  for(int t=0;t<2&&ok;t++){double G[4][5]={{0}};for(int i=0;i<k;i++){for(int j=0;j<k;j++)G[i][j]=t?M[R[i]][C[j]]:M[R[j]][C[i]];G[i][k]=-1;G[k][i]=1;}G[k][k+1]=1;
   int n=k+1;for(int c=0;c<n&&ok;c++){int pv=c;for(int i=c;i<n;i++)if(fabs(G[i][c])>fabs(G[pv][c]))pv=i;if(fabs(G[pv][c])<1e-9){ok=0;break;}for(int j=0;j<=n;j++){double z=G[c][j];G[c][j]=G[pv][j];G[pv][j]=z;}
    for(int i=0;i<n;i++)if(i!=c){double f=G[i][c]/G[c][c];for(int j=c;j<=n;j++)G[i][j]-=f*G[c][j];}}
   if(ok){for(int i=0;i<k;i++){X[t][i]=G[i][n]/G[i][i];if(X[t][i]<-1e-7)ok=0;}v=G[k][n]/G[k][k];}}
  if(!ok)continue; double P[3]={0},Q[3]={0};for(int i=0;i<k;i++){P[R[i]]=X[0][i];Q[C[i]]=X[1][i];}
  for(int j=0;j<nc;j++){double s=0;for(int i=0;i<3;i++)s+=P[i]*M[i][j];if(s<v-1e-6)ok=0;}
  for(int i=0;i<3;i++){double s=0;for(int j=0;j<nc;j++)s+=Q[j]*M[i][j];if(s>v+1e-6)ok=0;}
  if(ok){if(p)memcpy(p,P,24);if(q)memcpy(q,Q,24);return v;}}
 double best=0;for(int i=0;i<3;i++){double m=1;for(int j=0;j<nc;j++)if(M[i][j]<m)m=M[i][j];if(m>best)best=m;}return best;}
int main(int c,char**v){int*P[]={&HP,&CAP,&ST,&AD,&AS,&PF,&SHV,&OD,&OS,&BD,&BB,&BR,&PH,&MINH,&CA,&CH,&CO,&CP,&CD,&CS};for(int i=0;i<20;i++)*P[i]=atoi(v[2+i]);
 V=malloc(sizeof(float)*41*41*41*41*2);for(long i=0;i<41L*41*41*41*2;i++)V[i]=.5;
 for(int s=2;s<=2*HP;s++)for(int it=0;it<60;it++){double e=0;for(int a=1;a<=HP;a++){int d=s-a;if(d<1||d>HP)continue;
  for(int x=1;x<=CAP;x++)for(int y=1;y<=CAP;y++){double M[3][3];cell(a,d,x,y,M);for(int r=0;r<2;r++){double w=sol(M,3-r,0,0);int k=I(a,d,x,y,r);e=mx(e,fabs(w-V[k]));V[k]=w;}}}if(e<2e-4)break;}

 double u[3][3]={{0}},n=0,brk=0,lowh=0,nh=0,mv[6]={0},lead=0,ln=0;int G=100000;
 for(int g=0;g<G;g++){int h[2]={HP,HP},b[2]={ST,ST},a=0,r=0,first=-1,k=0;
  while(h[0]>0&&h[1]>0&&k<500){double M[3][3],p[3]={0},q[3]={0};cell(h[a],h[1-a],b[a],b[1-a],M);sol(M,3-r,p,q);
   double z=drand48();int i=z<p[0]?0:z<p[0]+p[1]?1:2;z=drand48();int j=z<q[0]?0:z<q[0]+q[1]?1:2;
    mv[i]++;mv[3+j]++;if(i==1){nh++;if(b[a]<BR)lowh++;}
   O o=out(h[a],h[1-a],b[a],b[1-a],i,j);h[a]=o.ha;h[1-a]=o.hd;b[a]=o.ba;b[1-a]=o.bd;r=o.r;brk+=o.brk;k++;
   if(first<0&&(h[0]<=HP/2||h[1]<=HP/2)&&h[0]!=h[1])first=h[0]>h[1]?0:1; a=1-a;}
  n+=k;if(first>=0){ln++;lead+=h[first]>0;}}
 double N=n;printf("%-26s len %.1f breaks/fight %.2f | atk %.0f hvy %.0f open %.0f | parry %.0f def %.0f strike %.0f | heavies below reset %.0f%% | first to halve foe wins %.0f%%\n",v[1],n/G,brk/G,mv[0]/N*100,mv[1]/N*100,mv[2]/N*100,mv[3]/N*100,mv[4]/N*100,mv[5]/N*100,100*lowh/nh,100*lead/ln);
 printf("   full vs low bravery, even HP: win %.2f\n",V[I(HP,HP,CAP,BR>2?3:1,0)]);}
