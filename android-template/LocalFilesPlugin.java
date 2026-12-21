package jp.lucia.writer;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name="LocalFiles")
public class LocalFilesPlugin extends Plugin {
    private static final int LIMIT=6_000_000;
    @PluginMethod public void open(PluginCall call) {
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        startActivityForResult(call,i,"opened");
    }
    @ActivityCallback private void opened(PluginCall call, ActivityResult result) {
        if(call==null)return;
        if(result.getResultCode()!=Activity.RESULT_OK || result.getData()==null){cancel(call);return;}
        Uri uri=result.getData().getData();
        if(uri==null){call.reject("ファイルがありません");return;}
        try(InputStream in=getContext().getContentResolver().openInputStream(uri);ByteArrayOutputStream out=new ByteArrayOutputStream()){
            if(in==null)throw new IOException("ファイルを開けません");
            byte[] buffer=new byte[8192];int n;
            while((n=in.read(buffer))!=-1){if(out.size()+n>LIMIT)throw new IOException("ファイルが大きすぎます");out.write(buffer,0,n);}
            String content=StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(out.toByteArray())).toString();
            String name="無題.txt";
            try(Cursor c=getContext().getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){if(c!=null&&c.moveToFirst())name=c.getString(0);}
            JSObject r=new JSObject();r.put("name",name==null?"無題.txt":name);r.put("content",content);call.resolve(r);
        }catch(Exception e){call.reject("ファイル読込失敗: "+e.getMessage());}
    }
    @PluginMethod public void save(PluginCall call) {
        String name=call.getString("name"), content=call.getString("content"),mime=call.getString("mime","text/plain");
        if(name==null||content==null||content.getBytes(StandardCharsets.UTF_8).length>LIMIT){call.reject("保存データが大きすぎるか不正です");return;}
        Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(mime);
        i.putExtra(Intent.EXTRA_TITLE,name);
        startActivityForResult(call,i,"saved");
    }
    @ActivityCallback private void saved(PluginCall call, ActivityResult result) {
        if(call==null)return;
        if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){cancel(call);return;}
        Uri uri=result.getData().getData();
        if(uri==null){call.reject("保存先がありません");return;}
        try(OutputStream out=getContext().getContentResolver().openOutputStream(uri,"wt")){
            if(out==null)throw new IOException("保存先を開けません");
            out.write(call.getString("content","").getBytes(StandardCharsets.UTF_8));
            out.flush();JSObject r=new JSObject();r.put("cancelled",false);call.resolve(r);
        }catch(Exception e){call.reject("ファイル保存失敗: "+e.getMessage());}
    }
    private void cancel(PluginCall call){JSObject r=new JSObject();r.put("cancelled",true);call.resolve(r);}
}
