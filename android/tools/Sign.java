import com.android.apksig.*; import java.io.*; import java.security.*; import java.security.cert.*; import java.util.*;
public class Sign{public static void main(String[] a)throws Exception{
 KeyStore ks=KeyStore.getInstance("PKCS12"); ks.load(new FileInputStream(a[0]),a[1].toCharArray());
 String al=ks.aliases().nextElement(); PrivateKey k=(PrivateKey)ks.getKey(al,a[1].toCharArray());
 X509Certificate c=(X509Certificate)ks.getCertificate(al);
 ApkSigner.SignerConfig sc=new ApkSigner.SignerConfig.Builder("GUIA",k,Collections.singletonList(c)).build();
 new ApkSigner.Builder(Collections.singletonList(sc)).setInputApk(new File(a[2])).setOutputApk(new File(a[3])).setMinSdkVersion(Integer.parseInt(a[4])).setV1SigningEnabled(false).setV2SigningEnabled(true).build().sign();
 ApkVerifier.Result r=new ApkVerifier.Builder(new File(a[3])).setMinCheckedPlatformVersion(24).build().verify();
 System.out.println("verified="+r.isVerified()+" v1="+r.isVerifiedUsingV1Scheme()+" v2="+r.isVerifiedUsingV2Scheme()); for(Object e:r.getErrors())System.out.println("ERR "+e);
}}
