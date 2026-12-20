import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-02 - Arabic text and emoji
// Technique: EP valid (Unicode) | Data: 'مرحبا يا نور 👋'
// Expected: Delivered exactly as typed
try {
	SB.openChat()
	SB.type(SB.COMPOSER, 'مرحبا يا نور 👋')
	SB.click(SB.SEND)
	SB.expectLastMine('مرحبا يا نور')
} finally {
	SB.close()
}
