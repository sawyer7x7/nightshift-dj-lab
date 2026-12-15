// Nightshift Master • optional read-only VirtualDJ 8 DSP, Windows x64.
// Select this on the MASTER bus. The SDK supplies stereo float samples.
// No deck commands, filesystem, registry, network or output audio.
#define _WIN32_WINNT 0x0601
#define NOMINMAX
#include "vdjDsp8.h"

#ifdef NIGHTSHIFT_NOCRT
// Standalone clang-cl build. A normal Visual Studio /MT build uses the CRT.
extern "C" { int _fltused = 0; }
void* operator new(size_t n) { return HeapAlloc(GetProcessHeap(),0,n); }
void operator delete(void* p) noexcept { if(p) HeapFree(GetProcessHeap(),0,p); }
void operator delete(void* p,size_t) noexcept { ::operator delete(p); }
extern "C" BOOL WINAPI DllMain(HINSTANCE,DWORD,void*) { return TRUE; }
#endif

namespace {
constexpr DWORD frames=1024, slots=48;
constexpr wchar_t address[]=L"\\\\.\\pipe\\Nightshift-Master-v1";
constexpr char hello[]="NSLIVE1\n";
LONG readAtomic(volatile LONG& value) { return InterlockedCompareExchange(&value,0,0); }

struct Block { DWORD hz, count, first; float samples[2*frames]; };
struct Packet { DWORD magic,hz,count,first; short mono[frames]; };
static_assert(sizeof(Packet)==16+frames*2 && sizeof(void*)==8 && sizeof(GUID)==16);
struct DeckFrame { DWORD known,pad; double value[12]; char title[196],artist[140]; };
struct DeckPacket { DWORD magic,sequence,took,parts; DeckFrame channels[4]; };
static_assert(sizeof(DeckFrame)==440 && sizeof(DeckPacket)==1776);
struct Channel {
    volatile LONG active, quitting, taking, writeAt, readAt;
    DWORD position;
    HANDLE wake, thread;
    Block ring[slots];
    Packet packet;
    HANDLE deckWake,deckThread;
    IVdjCallbacks8* cb;
    DeckPacket decks;
};

HANDLE openLink(const wchar_t* name=address) {
    // Local only, one receiver, default user DACL. Never block on a reader.
    return CreateNamedPipeW(name,PIPE_ACCESS_DUPLEX|FILE_FLAG_FIRST_PIPE_INSTANCE,
        PIPE_TYPE_BYTE|PIPE_READMODE_BYTE|PIPE_NOWAIT|PIPE_REJECT_REMOTE_CLIENTS,
        1,32768,64,0,nullptr);
}

bool sameDesktop(HANDLE pipe) {
    DWORD other=0,me=0;
    return GetNamedPipeClientSessionId(pipe,&other) &&
        ProcessIdToSessionId(GetCurrentProcessId(),&me) && other==me;
}

void serve(Channel& c,HANDLE pipe,LONG activation) {
    DWORD handshake=0;
    ULONGLONG since=0;
    bool connected=false;
    while(!readAtomic(c.quitting) && readAtomic(c.active)==activation) {
        if(!connected) {
            if(!ConnectNamedPipe(pipe,nullptr)) {
                const DWORD err=GetLastError();
                if(err==ERROR_PIPE_LISTENING){WaitForSingleObject(c.wake,24);continue;}
                if(err!=ERROR_PIPE_CONNECTED) return;
            }
            if(!sameDesktop(pipe))return;
            connected=true; since=GetTickCount64();
        }
        if(handshake<sizeof(hello)-1) {
            if(GetTickCount64()-since>1800)return;
            char input[sizeof(hello)];
            DWORD got=0;
            if(!ReadFile(pipe,input,DWORD(sizeof(hello)-1-handshake),&got,nullptr)){
                if(GetLastError()!=ERROR_NO_DATA)return;
                WaitForSingleObject(c.wake,5);
                continue;
            }
            if(!got)return;
            for(DWORD j=0;j<got;j++)if(input[j]!=hello[handshake++])return;
            if(handshake<sizeof(hello)-1)continue;
            InterlockedExchange(&c.readAt,readAtomic(c.writeAt));
            InterlockedExchange(&c.taking,activation);
        }
        LONG r=readAtomic(c.readAt),w=readAtomic(c.writeAt);
        if(r==w){
            DWORD waiting=0;
            if(!PeekNamedPipe(pipe,nullptr,0,nullptr,&waiting,nullptr)||waiting)return;
            WaitForSingleObject(c.wake,3);continue;
        }
        const Block& block=c.ring[r];
        Packet& p=c.packet;
        p.magic=0x3141534E; // NSA1
        p.hz=block.hz;p.count=block.count;p.first=block.first;
        for(DWORD i=0;i<block.count;i++) {
            float value=(block.samples[i*2]+block.samples[i*2+1])*0.5f;
            p.mono[i]=(value!=value)?0:value<=-1.f?-32768:value>=1.f?32767:short(value*32767.f);
        }
        InterlockedExchange(&c.readAt,(r+1)%slots);
        const DWORD bytes=16+p.count*2;
        DWORD sent=0;
        if(readAtomic(c.active)!=activation||!WriteFile(pipe,&p,bytes,&sent,nullptr)||sent!=bytes)return;
    }
}

DWORD WINAPI consume(void* data) {
    Channel& c=*static_cast<Channel*>(data);
    while(!readAtomic(c.quitting)) {
        const LONG id=readAtomic(c.active);
        if(!id){ WaitForSingleObject(c.wake,INFINITE);continue; }
        HANDLE handle=openLink();
        if(handle==INVALID_HANDLE_VALUE){WaitForSingleObject(c.wake,300);continue;}
        serve(c,handle,id);
        InterlockedExchange(&c.taking,0);
        DisconnectNamedPipe(handle);
        CloseHandle(handle);
    }
    return 0;
}


// A second opt-in local stream for per-deck readings. The only accepted
// messages are fixed handshakes. No command strings come from the pipe.
constexpr wchar_t deckAddress[]=L"\\\\.\\pipe\\Nightshift-Decks-v1";
constexpr char plainHello[]="NSDECK1\n",partsHello[]="NSPART1\n";
constexpr const char* fields[]={
    "is_audible","get_bpm","get_beatpos","volume","eq_low","get_level",
    "has_stems 'ready'","stem 'Vocal'","stem 'Instru'","stem 'Kick'","stem 'HiHat'","stem 'Bass'",
    "get_title","get_artist"
};
static_assert(sizeof(plainHello)==sizeof(partsHello) && sizeof(plainHello)==9);

int acceptDeckReader(Channel& c,HANDLE pipe,LONG activation) {
    bool connected=false;ULONGLONG start=0;
    char input[8];DWORD used=0;
    while(!readAtomic(c.quitting) && readAtomic(c.active)==activation){
        if(!connected){
            if(!ConnectNamedPipe(pipe,nullptr)){
                const DWORD err=GetLastError();
                if(err==ERROR_PIPE_LISTENING){WaitForSingleObject(c.deckWake,30);continue;}
                if(err!=ERROR_PIPE_CONNECTED)return 0;
            }
            if(!sameDesktop(pipe))return 0;
            connected=true;start=GetTickCount64();
        }
        if(GetTickCount64()-start>1800)return 0;
        DWORD n=0;
        if(!ReadFile(pipe,input+used,8-used,&n,nullptr)){
            if(GetLastError()!=ERROR_NO_DATA)return 0;
            WaitForSingleObject(c.deckWake,5);continue;
        }
        if(!n)return 0;
        used+=n;
        if(used==8){
            bool plain=true,parts=true;
            for(int j=0;j<8;j++){
                if(input[j]!=plainHello[j])plain=false;
                if(input[j]!=partsHello[j])parts=false;
            }
            return plain?1:parts?2:0;
        }
    }
    return 0;
}

bool observe(Channel& c,DeckFrame& out,int d,int i) {
    char verb[40]="deck 1 ";
    verb[5]=char('1'+d);
    int j=0;
    for(;j<32&&fields[i][j];j++)verb[7+j]=fields[i][j];
    verb[7+j]=0;
    if(i>=12){
        char* dst=i==12?out.title:out.artist;
        const int length=i==12?sizeof(out.title):sizeof(out.artist);
        if(c.cb->GetStringInfo(verb,dst,length-1)!=S_OK)return false;
        dst[length-1]=0;
    } else {
        double n=-99999999.;
        if(c.cb->GetInfo(verb,&n)!=S_OK||!(n>=-1000000.&&n<10000000.))return false;
        out.value[i]=n;
    }
    out.known|=1u<<i;
    return true;
}

void sendDecks(Channel& c,HANDLE pipe,LONG activation,int mode) {
    DeckPacket& packet=c.decks;
    DWORD sequence=0,previous=0;
    while(!readAtomic(c.quitting)&&readAtomic(c.active)==activation) {
        DWORD unread=0;
        if(!PeekNamedPipe(pipe,nullptr,0,nullptr,&unread,nullptr)||unread)return;
        const auto start=GetTickCount64();
        // All unused bytes are zero, including deck names after going off air.
        volatile unsigned char* memory=reinterpret_cast<unsigned char*>(&packet);
        for(DWORD j=0;j<sizeof(packet);j++)memory[j]=0;
        packet.magic=0x3144534e; // NSD1
        packet.sequence=sequence++;
        packet.parts=mode==2;
        DWORD current=0;
        for(int d=0;d<4;d++){
            DeckFrame& out=packet.channels[d];
            if(readAtomic(c.active)!=activation)return;
            if(!observe(c,out,d,0)||out.value[0]!=1.)continue;
            current|=1u<<d;
            const bool labels=!(previous&(1u<<d))||packet.sequence%9==0;
            for(int i=1;i<14;i++){
                if(readAtomic(c.active)!=activation)return;
                if(i>=12&&!labels)break;
                if(i>=6&&i<12&&(mode!=2||(i>6&&out.value[6]!=1.)))continue;
                observe(c,out,d,i);
            }
        }
        previous=current;
        packet.took=DWORD(GetTickCount64()-start);
        DWORD sent=0;
        if(readAtomic(c.active)!=activation||!WriteFile(pipe,&packet,sizeof(packet),&sent,nullptr)||sent!=sizeof(packet))return;
        WaitForSingleObject(c.deckWake,packet.took<90?100-packet.took:55);
    }
}

DWORD WINAPI deckWorker(void* data) {
    Channel& c=*static_cast<Channel*>(data);
    while(!readAtomic(c.quitting)){
        const LONG id=readAtomic(c.active);
        if(!id){WaitForSingleObject(c.deckWake,INFINITE);continue;}
        HANDLE pipe=openLink(deckAddress);
        if(pipe==INVALID_HANDLE_VALUE){WaitForSingleObject(c.deckWake,350);continue;}
        const int mode=acceptDeckReader(c,pipe,id);
        if(mode)sendDecks(c,pipe,id,mode);
        DisconnectNamedPipe(pipe);CloseHandle(pipe);
    }
    return 0;
}

class Master final : public IVdjPluginDsp8 {
    Channel* channel=nullptr;
    LONG generation=0;
public:
    HRESULT VDJ_API OnGetPluginInfo(TVdjPluginInfo8* info) override {
        if(!info)return E_POINTER;
        info->PluginName="Nightshift Master";
        info->Author="Nightshift";
        info->Description="Send this bus to a local Nightshift practice session. Use on MASTER only.";
        info->Version="0.3.0 beta 2";
        info->Bitmap=nullptr;
        info->Flags=VDJFLAG_PROCESSLAST;
        return S_OK;
    }
    HRESULT VDJ_API OnStart() override {
        if(!channel) {
            auto* c=static_cast<Channel*>(HeapAlloc(GetProcessHeap(),HEAP_ZERO_MEMORY,sizeof(Channel)));
            if(!c)return E_OUTOFMEMORY;
            c->wake=CreateEventW(nullptr,FALSE,FALSE,nullptr);
            if(c->wake)c->thread=CreateThread(nullptr,0,consume,c,0,nullptr);
            if(!c->thread){
                if(c->wake)CloseHandle(c->wake);
                HeapFree(GetProcessHeap(),0,c);return E_FAIL;
            }
            // Both polling and pipe IO stay off OnProcessSamples. Audio still
            // works if this host doesn't supply deck callbacks.
            c->cb=cb;
            if(c->cb){
                c->deckWake=CreateEventW(nullptr,FALSE,FALSE,nullptr);
                if(c->deckWake)c->deckThread=CreateThread(nullptr,0,deckWorker,c,0,nullptr);
            }
            channel=c;
        }
        generation=generation==0x7FFFFFFF?1:generation+1;
        InterlockedExchange(&channel->active,generation);
        SetEvent(channel->wake);
        if(channel->deckWake)SetEvent(channel->deckWake);
        return S_OK;
    }
    HRESULT VDJ_API OnStop() override {
        if(channel) {
            InterlockedExchange(&channel->active,0);
            SetEvent(channel->wake);
            if(channel->deckWake)SetEvent(channel->deckWake);
        }
        return S_OK;
    }
    ~Master() override {
        if(channel){
            InterlockedExchange(&channel->quitting,1);
            OnStop();
            WaitForSingleObject(channel->thread,INFINITE);
            if(channel->deckThread){
                WaitForSingleObject(channel->deckThread,INFINITE);
                CloseHandle(channel->deckThread);
            }
            if(channel->deckWake)CloseHandle(channel->deckWake);
            CloseHandle(channel->thread);
            CloseHandle(channel->wake);
            HeapFree(GetProcessHeap(),0,channel);
        }
    }
    HRESULT VDJ_API OnProcessSamples(float* buffer,int nb) override {
        // Single producer. No allocations, locks, OS calls, disk or pipe writes.
        // Never modify buffer. Drop the analysis copy on overflow.
        Channel* c=channel;
        if(!c||!buffer||nb<=0||SampleRate<8000||SampleRate>192000)return S_OK;
        const LONG take=readAtomic(c->taking);
        if(!take||take!=readAtomic(c->active))return S_OK;
        DWORD first=c->position;
        c->position+=DWORD(nb);
        for(DWORD offset=0;offset<DWORD(nb);offset+=frames) {
            const LONG w=readAtomic(c->writeAt),next=(w+1)%slots;
            if(next==readAtomic(c->readAt))break;
            auto& b=c->ring[w];
            b.hz=DWORD(SampleRate);
            b.count=DWORD(nb)-offset<frames?DWORD(nb)-offset:frames;
            b.first=first+offset;
            const float* src=buffer+2*offset;
            for(DWORD i=0;i<b.count*2;i++)b.samples[i]=src[i];
            if(take!=readAtomic(c->taking)||take!=readAtomic(c->active))break;
            InterlockedExchange(&c->writeAt,next);
        }
        return S_OK;
    }
};

bool match(const GUID& a,const GUID& b) {
    if(a.Data1!=b.Data1||a.Data2!=b.Data2||a.Data3!=b.Data3)return false;
    for(unsigned i=0;i<8;i++)if(a.Data4[i]!=b.Data4[i])return false;
    return true;
}
}

extern "C" VDJ_EXPORT HRESULT VDJ_API DllGetClassObject(const GUID& cls,const GUID& iid,void** out) {
    if(!out)return E_POINTER;
    *out=nullptr;
    if(!match(cls,CLSID_VdjPlugin8))return CLASS_E_CLASSNOTAVAILABLE;
    if(!match(iid,IID_IVdjPluginDsp8))return E_NOINTERFACE;
    *out=static_cast<IVdjPluginDsp8*>(new Master());
    return *out?S_OK:E_OUTOFMEMORY;
}
