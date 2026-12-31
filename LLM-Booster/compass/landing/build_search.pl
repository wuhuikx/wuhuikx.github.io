#!/usr/bin/env perl
# Builds search.js (the configuration searches on performance.html) from two public pages of the Compass dashboard.
# usage, in this folder: perl build_search.pl ../index.html ../dsv41_pd_c32c64_search.html <commit of the first file> > search.js
use strict; use warnings; use JSON::PP; binmode(STDOUT, ":raw");
my ($file, $report, $commit) = @ARGV; die "usage\n" unless $commit;
my %d; open my $h, "<:raw", $file or die "$file: $!";
while (<$h>) { $d{$1} = JSON::PP->new->utf8->relaxed->decode($2) if /^const (CURVES|PD|ROOF_LAYOUTS)\s*=\s*(.*?);?\s*$/s; }
close $h; die "constants not found\n" unless $d{CURVES} && $d{PD} && $d{ROOF_LAYOUTS};
sub sig { my ($v,$n)=@_; return undef unless defined $v; return 0+sprintf("%.${n}g",$v); }
sub split_ { my ($np,$gp,$tp,$nd,$gd,$td,$o)=@_; return { p=>[$np,$gp,$tp], d=>[$nd,$gd,$td], ($o ? (o=>$o) : ()) }; }   # prefill and decode: [instances, GPUs each, layout]
sub want { my ($s,$g,$who)=@_; my $n = $s->{s} ? $s->{s}[0] : $s->{p}[0]*$s->{p}[1]+$s->{d}[0]*$s->{d}[1]; die "$who: $n GPUs, the source says $g\n" unless $n==$g; $s->{g}=0+$n; return $s; }
my @out;

# ---------- 1. DeepSeek-V4.1-Flash at 32 and 64 sessions: every candidate of the search report, and the measured runs
my %C = (R32=>[1,4,'DEP4',1,8,'TP8'], C32a=>[1,2,'DEP2',1,8,'TP8'], C32d=>[1,2,'DEP2',1,8,'DEP8'], C32b=>[2,2,'DEP2',1,8,'TP8'], C32c=>[1,4,'DEP4',1,8,'DEP8'],
 R64=>[1,4,'DEP4',1,8,'DEP8'], C64a=>[1,2,'DEP2',1,8,'DEP8'], C64b=>[2,2,'DEP2',1,8,'DEP8'], C64c=>[1,4,'DEP4',1,8,'TP8'], C64d=>[1,2,'DEP2',1,8,'TP8'], C64e=>[1,4,'DEP4',2,8,'TP8']);
for my $b (['C64a','C64a'],['R64','R64']) { $C{"$b->[0]$_->[0]"} = [@{$C{$b->[1]}}, $_->[1]] for (['lt','least_tokens'],['eh','early handoff'],['rr','round_robin'],['ps','prefix_spread']); }
open $h, "<:raw", $report or die "$report: $!"; my $html = do { local $/; <$h> }; close $h; my @tab;
while ($html =~ /<table.*?<\/table>/sg) { my $t=$&; my @r;
  while ($t =~ /<tr.*?<\/tr>/sg) { my $r=$&; my @c; while ($r =~ /<t[hd][^>]*>(.*?)<\/t[hd]>/sg) { my $x=$1; $x =~ s/<[^>]+>/ /g; $x =~ s/&[a-z]+;/ /g; $x =~ s/\s+/ /g; $x =~ s/^ | $//g; $x =~ s/\xE2\x88\x92/-/g; push @c,$x; } push @r,\@c; }
  push @tab,\@r; }
sub num { my $x=shift; $x =~ s/,//g; die "no number in '$x'\n" unless $x =~ /([+-]?\d+(?:\.\d+)?)/; return 0+$1; }
sub row { my ($n,$col,$re)=@_; my @r = grep { ($_->[$col]//'') =~ $re } map { @$_ } grep { @{$_->[0]}==$n } @tab; die "the search report has changed ($re)\n" unless @r; return $r[0]; }
my %pd = map { ($_->{id}=>$_) } @{$d{PD}{cards}{dsv41}{panels}};
for my $x ([32,'R32','C32a'],[64,'R64','C64a']) { my ($c,$base,$pick)=@$x; my (@s,%i);
  my ($t) = grep { @{$_->[0]}==10 && $_->[1][0] eq $base } @tab or die "the search report has changed\n";
  for my $r (@$t[1..$#$t]) { my $id=$r->[0]; $C{$id} or die "unknown candidate $id\n"; my $s=want(split_(@{$C{$id}}), num($r->[2]), $id);
    @$s{qw(runs dx dy)} = (num($r->[3]),num($r->[6]),num($r->[7])); $s->{pts}=[{c=>$c,s=>[num($r->[4]),num($r->[5]),num($r->[8])/1000]}]; $i{$id}=@s; push @s,$s; }
  for my $q (@{$pd{"c$c"}{pts}}) { my $s=$s[$i{$q->{id}}]; die "$q->{id}: $q->{gpus} GPUs\n" unless $s->{g}==$q->{gpus}; my $k = $q->{kind} eq 'sim' ? 's' : 'r'; my $old=$s->{pts}[0]{s};
    $s->{pts}[0]{$k}=[sig($q->{x},5),sig($q->{y},6),sig($q->{ttft90}/1000,4)]; die "$q->{id}: dashboard and report differ\n" if $k eq 's' && abs($old->[1]/$q->{y}-1)>.002; }
  if ($c==32) { my @xy = row(10,0,qr/^VAL32_C32d/)->[5] =~ /([\d.]+) \/ ([\d,]+)/ or die "C32d\n"; $s[$i{C32d}]{pts}[0]{r}=[0+$xy[0],num($xy[1]),num(row(12,0,qr/^VAL32_C32d/)->[4])/1000]; }
  push @out, {id=>"v41-few-$c",m=>'dsv41',kind=>'few',c=>$c,base=>$i{$base},pick=>$i{$pick},set=>\@s}; }

# ---------- 2. the same model at 512 to 1,280 sessions: every number of instances the dashboard has at that load
my %base = (512=>'2p1d',768=>'2p1d',1280=>'3p1d');   # the public recipe
for my $c (512,768,1280) { my (@s,%i); my $f=sub { my $o=shift; [sig($o->{int90},5),sig($o->{thr},6),sig($o->{ttft90}/1000,4)] };
  for my $q (sort { $a->{gpus} <=> $b->{gpus} } @{$d{CURVES}{configs}}) { my ($np,$nd)=$q->{id} =~ /^dsv41\.l(\d)p(\d)d$/ or next; my ($p)=grep { $_->{c}==$c && $_->{sim_mean} } @{$q->{points}} or next;
    my $s=want(split_(0+$np,2,'DEP2',0+$nd,8,'DEP8'),$q->{gpus},$q->{id}); $s->{pts}=[{c=>$c,s=>$f->($p->{sim_mean}),($p->{real} ? (r=>$f->($p->{real})) : ())}]; $i{"${np}p${nd}d"}=@s; push @s,$s; }
  my $w=0; for (0..$#s) { $w=$_ if $s[$_]{pts}[0]{s}[1] > $s[$w]{pts}[0]{s}[1]; }
  push @out, {id=>"v41-ratio-$c",m=>'dsv41',kind=>'ratio',c=>$c,base=>$i{$base{$c}}//die("no baseline\n"),pick=>$w,set=>\@s}; }

# ---------- 3. MiniMax-M3.1-Flash, two layouts for decode; the measured runs have throughput only
{ my %s=(A=>want(split_(1,4,'PP4',1,4,'TP4','indexer CP4'),8,'A'),B=>want(split_(1,4,'PP4',1,4,'DEP4'),8,'B')); my $n=0;
  for my $q (@{$d{PD}{cards}{m31}{panels}[0]{pts}}) { my $s=$s{$q->{cfg}} or die "m31 $q->{cfg}\n"; $n++;
    push @{$s->{pts}}, {c=>0+$q->{c},s=>[sig($q->{x},5),sig($q->{y},6),sig($q->{ttft90},4)],(defined $q->{real_y} ? (r=>[undef,0+$q->{real_y},undef]) : ()),($q->{excluded} ? (far=>1) : ()),($q->{rec} ? (rec=>1) : ())}; }
  die "m31: $n points\n" unless $n==12; push @out, {id=>'m31-decode',m=>'m31',kind=>'decode',base=>1,pick=>0,set=>[@s{qw(A B)}]}; }

# ---------- 4. MiniMax-M3.1-Flash, what limits one prefill and two decode instances: today, repaired, and faster loads from the store
{ my (%s,@o,%seen);
  for my $q (map { @{$_->{pts}} } @{$d{PD}{cards}{m31cap}{panels}}) { next if $seen{$q->{id}}++; my $k = $q->{cfg} eq 'nowreal' ? 'now' : $q->{cfg};
    my $s=$s{$k} ||= do { my $n=want(split_(1,4,'PP4',2,4,'TP4'),$q->{gpus},$q->{id}); $n->{what}=$k; push @o,$k; $n };
    my $v=[sig($q->{x},5),sig($q->{y},6),sig($q->{ttft90},4)];
    if ($q->{kind} eq 'real') { $s->{real}{$q->{c}}=$v; next }
    push @{$s->{pts}}, {c=>0+$q->{c},st=>0+$q->{store},s=>$v,($q->{trap} ? (trap=>1) : ())}; }
  my $now=$s{now}; for my $p (@{$now->{pts}}) { my $r=delete $now->{real}{$p->{c}}; $p->{r}=$r if $r; } die "m31cap\n" if %{$now->{real}}; delete $now->{real};
  @o = grep { $s{$_} } qw(now s800 s848 s1024 s1152 ptok08 sl05 combo); die "m31cap: ".keys(%s)." lines\n" unless @o==keys %s; my %i; @i{@o}=(0..$#o);
  push @out, {id=>'m31-store',m=>'m31',kind=>'store',base=>$i{now},pick=>$i{s1152},set=>[@s{@o}]}; }

# ---------- 5. layouts ranked with the step roofline alone, for every model
my %R = ('dsv41.rk1'=>[1,4,'DEP4',1,4,'DEP4'],'dsv41.rk2'=>[1,4,'DEP4',1,8,'TP8'],'dsv41.rk3'=>[1,4,'DEP4',1,8,'DEP8'],'dsv41.rk4'=>[1,4,'DEP4',2,4,'DEP4'],'dsv41.rk6'=>[2,2,'DEP2',2,4,'DEP4'],'dsv41.rk7'=>[2,4,'DEP4',1,8,'DEP8'],'dsv41.rk8'=>[2,4,'DEP4',2,8,'DEP8'],
 'glm.g1'=>[1,4,'TP4',1,4,'TP4'],'glm.g2'=>[2,4,'TP4',1,4,'TP4'],'glm.g3'=>[1,4,'TP4',2,4,'TP4'],'glm.g6'=>[1,8,'TP8',1,8,'TP8'],
 'kimi.k1'=>[1,8,'TP8 + DCP8',1,8,'TP8 + DCP8'],'kimi.k2'=>[1,8,'TP8 + DCP8',2,8,'TP8 + DCP8'],'kimi.k3'=>[2,8,'TP8 + DCP8',1,8,'TP8 + DCP8'],'kimi.k4'=>[1,8,'TP8',1,8,'TP8'],
 'm31.m1'=>[1,4,'PP4',1,4,'TP4','indexer CP4'],'m31.m2'=>[1,4,'PP4',1,4,'DEP4'],'m31.m3'=>[1,4,'PP4',2,4,'TP4'],'m31.m4'=>[1,4,'PP4',2,4,'DEP4'],'m31.m5'=>[2,4,'PP4',1,4,'TP4'],
 'qwen.q0'=>1,(map { ("qwen.q$_"=>[1,1,'TP1',$_,1,'TP1']) } 1..4),'qwen.q5'=>[2,1,'TP1',2,1,'TP1']);
for my $m (map { $_->{id} } @{$d{CURVES}{models}}) { my $k=$d{ROOF_LAYOUTS}{$m} or next; my @s;
  for my $l (@{$k->{layouts}}) { my $r=$R{$l->{id}} or die "unknown layout $l->{id}\n"; my $s=want(ref $r ? split_(@$r) : {s=>[$r,'TP1']},$l->{gpus},$l->{id});
    my ($np,$nd) = $l->{name} =~ /^(\d)P(\d)D/; die "$l->{id}: $l->{name}\n" if $np && ($np!=$s->{p}[0] || $nd!=$s->{d}[0]);
    $s->{pts}=[map { {c=>0+$_->{c},o=>[sig($_->{x},5),sig($_->{y},6),sig($_->{ttft90},4)]} } @{$l->{points}}]; push @s,$s; }
  push @out, {id=>"$m-roof",m=>$m,kind=>'roof',set=>\@s}; }

print "// Generated by build_search.pl from dashboard/compass/index.html at ".substr($commit,0,8)." and dsv41_pd_c32c64_search.html. Do not edit by hand.\n",
 "// set = the setups compared: p, d = [instances, GPUs each, layout], s = [GPUs, layout] of a single instance, o = option, g = GPUs, runs = simulations averaged, dx and dy = change of speed and throughput in %, same request order\n",
 "// pts: c = sessions, s = simulated, r = measured, o = step roofline: [P90 tokens/s per user, tokens/s per GPU, P90 first token s]; st = store GiB per pool, trap = collapsed, far = extrapolated, rec = named by compass advice\n",
 "window.COMPASS_SEARCH=", JSON::PP->new->utf8->canonical->encode(\@out), ";\n";
print STDERR join("\n", map { my $o=$_; "$o->{id}: ".@{$o->{set}}." setups, ".(map { @{$_->{pts}} } @{$o->{set}})." points, ".(grep { $_->{r} } map { @{$_->{pts}} } @{$o->{set}})." measured".(defined $o->{pick} ? ", baseline $o->{base}, pick $o->{pick}" : "") } @out), "\n";
